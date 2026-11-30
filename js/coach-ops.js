/**
 * VarsityHub - Coach Operations Service (coach-ops.js)
 * Implements:
 * - Coach-authored Practice & Training Schedules (draft, publish, edit, cancel, versioning, overlap warning)
 * - Per-athlete Delivery Queue (in-app + DESIGN.md email preview, idempotency key, read tracking, resend)
 * - Athlete Availability & Health Status Board + Append-only History (no individual medical details for Admin)
 * - Scoped Coach-Athlete Messaging (Admin blocked from reading threads)
 * - Admin-to-Coach Announcements with Acknowledgements
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  const KEYS = {
    SCHEDULES: 'vh.v1.schedules',
    DELIVERIES: 'vh.v1.schedule_deliveries',
    AVAILABILITY: 'vh.v1.athlete_availability',
    AVAILABILITY_HIST: 'vh.v1.availability_history',
    MESSAGES: 'vh.v1.coach_messages',
    ANNOUNCEMENTS: 'vh.v1.announcements',
    RECEIPTS: 'vh.v1.announcement_receipts',
    COACH_REPORTS: 'vh.v1.coach_reports'
  };

  function safeRead(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeWrite(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      return false;
    }
  }

  function makeId(prefix) {
    if (window.VH.utils && typeof window.VH.utils.generateId === 'function') {
      return window.VH.utils.generateId(prefix);
    }
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function formatManilaDateTime(dateStr, timeStr) {
    try {
      const d = timeStr ? new Date(dateStr + 'T' + timeStr + ':00+08:00') : new Date(dateStr);
      if (isNaN(d.getTime())) return (dateStr || '') + (timeStr ? ' ' + timeStr : '');
      return d.toLocaleString('en-US', {
        timeZone: 'Asia/Manila',
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      }) + ' (Asia/Manila)';
    } catch (e) {
      return (dateStr || '') + (timeStr ? ' ' + timeStr : '');
    }
  }

  function normDiv(div) {
    if (window.VH.rbac && typeof window.VH.rbac.normalizeDivision === 'function') {
      return window.VH.rbac.normalizeDivision(div);
    }
    return String(div || 'All').trim() || 'All';
  }

  function addDaysIso(baseIso, days) {
    const d = baseIso ? new Date(String(baseIso).slice(0, 10) + 'T00:00:00') : new Date();
    if (isNaN(d.getTime())) return '';
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + (Number(days) || 0));
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function resolveExpiredSuspension(athleteOrId, todayInput) {
    const ath = typeof athleteOrId === 'string'
      ? (window.VH.records && window.VH.records.athletes ? window.VH.records.athletes.get(athleteOrId) : null)
      : athleteOrId;
    if (!ath || String(ath.status || '').trim() !== 'Suspended' || !ath.suspendedUntil) return ath;

    const todayStr = todayInput
      ? String(todayInput).slice(0, 10)
      : (() => {
          const n = new Date();
          return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
        })();
    const endStr = String(ath.suspendedUntil).slice(0, 10);
    if (!endStr || todayStr < endStr) return ath;

    const existingValid = String(ath.preSuspensionValidUntil || ath.validUntil || ath.clearanceValidUntil || '').slice(0, 10);
    const nextValidUntil = (existingValid && existingValid >= todayStr) ? existingValid : addDaysIso(todayStr, 365);

    let updated = ath;
    if (window.VH.records && window.VH.records.athletes && typeof window.VH.records.athletes.update === 'function') {
      updated = window.VH.records.athletes.update(ath.id, {
        status: 'Active',
        clearanceState: 'Cleared',
        validUntil: nextValidUntil,
        clearanceValidUntil: nextValidUntil,
        suspendedAt: '',
        suspendedUntil: '',
        suspensionDays: 0,
        suspensionReason: '',
        preSuspensionValidUntil: ''
      }) || ath;
    }

    const availMap = safeRead(KEYS.AVAILABILITY, {});
    if (availMap[ath.id] && availMap[ath.id].status === 'Uncleared to play') {
      availMap[ath.id].status = 'Cleared to play';
      availMap[ath.id].updatedByName = 'System Auto-Clearance';
      availMap[ath.id].updatedAt = new Date().toISOString();
      safeWrite(KEYS.AVAILABILITY, availMap);
    }

    if (window.VH.rbac && typeof window.VH.rbac.logAudit === 'function') {
      window.VH.rbac.logAudit('suspension_auto_cleared', 'athletes', ath.id, { status: 'Suspended', suspendedUntil: endStr }, {
        status: 'Active',
        clearanceState: 'Cleared',
        validUntil: nextValidUntil
      });
    }
    return updated;
  }

  function resolveAthleteDivision(athlete, category) {
    if (athlete && athlete.division) return normDiv(athlete.division);
    if (athlete && athlete.gender) {
      const g = String(athlete.gender).toLowerCase();
      if (g === 'male' || g === "men's" || g === 'mens') return "Men's";
      if (g === 'female' || g === "women's" || g === 'womens') return "Women's";
    }
    if (category) return normDiv(category.genderDivision || category.gender || 'All');
    return 'All';
  }

  function divisionMatches(athDiv, targetDiv) {
    const t = normDiv(targetDiv);
    const a = normDiv(athDiv);
    if (!t || t === 'All' || t === 'Co-Ed') return true;
    if (!a || a === 'All' || a === 'Co-Ed') return true;
    return a.toLowerCase() === t.toLowerCase();
  }

  function getAssignedAthletes(coachId) {
    if (!window.VH.rbac || !window.VH.records || !window.VH.records.athletes) return [];
    const assignments = window.VH.rbac.getCoachAssignments(coachId);
    const categories = window.VH.records.categories ? window.VH.records.categories.list() : [];
    return window.VH.records.athletes.list(a => {
      const cat = categories.find(c => c.id === a.categoryId);
      const athDiv = resolveAthleteDivision(a, cat);
      return assignments.some(asg => asg.categoryId === a.categoryId && divisionMatches(athDiv, asg.divisionId));
    });
  }

  function buildEmailSubject(sched, catName, prefix) {
    const div = sched.divisionId || 'All';
    const typeLabel = sched.type === 'training' ? 'Training' : 'Practice';
    const d = new Date(sched.date + 'T' + (sched.startTime || '08:00') + ':00+08:00');
    const datePart = isNaN(d.getTime()) ? sched.date : d.toLocaleDateString('en-US', { timeZone: 'Asia/Manila', weekday: 'short', day: 'numeric', month: 'short' });
    const timePart = window.VH.utils ? window.VH.utils.formatTime(sched.startTime) : sched.startTime;
    const tag = prefix ? (prefix + ': ') : '';
    return `${tag}[${catName} · ${div}] ${typeLabel}, ${datePart}, ${timePart}`;
  }

  function buildEmailHtml(sched, catName, coachName, prefix) {
    const esc = window.VH.utils ? window.VH.utils.escapeHTML : (s => String(s || ''));
    const whenText = formatManilaDateTime(sched.date, sched.startTime) + ' – ' + (window.VH.utils ? window.VH.utils.formatTime(sched.endTime) : sched.endTime);
    const bannerLabel = prefix ? `${prefix.toUpperCase()} SCHEDULE` : 'NEW SCHEDULE PUBLISHED';
    return `
      <div style="background:#F8FAFC; padding:24px; font-family:Inter, Arial, sans-serif; color:#0F172A;">
        <div style="max-width:560px; margin:0 auto; background:#FFFFFF; border:1px solid #E2E8F0; border-radius:0px; padding:28px;">
          <div style="font-size:11px; font-weight:800; color:#14532D; text-transform:uppercase; letter-spacing:0.06em;">APEX STATE ATHLETICS • ${esc(bannerLabel)}</div>
          <h2 style="font-size:20px; font-weight:700; text-transform:uppercase; margin:8px 0 12px 0; color:#0F172A;">${esc(sched.title)}</h2>
          <div style="border-top:1px solid #E2E8F0; border-bottom:1px solid #E2E8F0; padding:12px 0; font-size:13px; line-height:1.6;">
            <div><strong>Discipline:</strong> ${esc(catName)} (${esc(sched.divisionId || 'Varsity')})</div>
            <div><strong>Type:</strong> ${esc(sched.type === 'training' ? 'Training' : 'Practice')}</div>
            <div><strong>When:</strong> ${esc(whenText)}</div>
            <div><strong>Venue:</strong> ${esc(sched.venue)}</div>
            <div><strong>Coach:</strong> ${esc(coachName)}</div>
            ${sched.notes ? `<div style="margin-top:6px;"><strong>Notes:</strong> ${esc(sched.notes)}</div>` : ''}
          </div>
          <div style="margin-top:20px;">
            <a href="athlete.html" style="display:inline-block; background:#14532D; color:#FFFFFF; font-family:Arial, sans-serif; font-size:14px; font-weight:600; padding:12px 24px; border-radius:3px; text-decoration:none;">
              Open in Athlete Portal →
            </a>
          </div>
        </div>
      </div>
    `;
  }

  function checkOverlaps(coachId, payload, excludeScheduleId) {
    const schedules = safeRead(KEYS.SCHEDULES, []);
    const targetCats = new Set(payload.categoryIds || [payload.categoryId]);
    return schedules.filter(s => {
      if (s.id === excludeScheduleId || s.status === 'cancelled') return false;
      if (s.date !== payload.date) return false;
      const sCats = s.audiences ? s.audiences.map(a => a.categoryId) : [s.categoryId];
      if (!sCats.some(cid => targetCats.has(cid))) return false;
      return (payload.startTime < s.endTime) && (payload.endTime > s.startTime);
    });
  }

  function validateSchedulePayload(coachId, payload) {
    const user = window.VH.rbac ? window.VH.rbac.getUserById(coachId) : null;
    if (!user || user.role !== 'coach' || user.status !== 'active') {
      return { ok: false, error: 'Active coach account required.' };
    }
    const targetCatIds = Array.isArray(payload.categoryIds) && payload.categoryIds.length > 0
      ? payload.categoryIds
      : (payload.categoryId ? [payload.categoryId] : []);
    if (targetCatIds.length === 0) return { ok: false, error: 'Select at least one assigned team.' };

    const assignments = window.VH.rbac.getCoachAssignments(coachId);
    let resolvedDiv = payload.divisionId ? normDiv(payload.divisionId) : null;
    if (!resolvedDiv) {
      const matchedAsg = assignments.find(a => a.categoryId === targetCatIds[0]);
      resolvedDiv = matchedAsg ? normDiv(matchedAsg.divisionId) : null;
    }

    for (const cid of targetCatIds) {
      if (!window.VH.rbac.canCoachAccessTeam(coachId, cid, resolvedDiv)) {
        window.VH.rbac.logAudit('unauthorized_schedule_target', 'schedules', cid, null, { coachId: coachId, divisionId: resolvedDiv });
        return { ok: false, error: 'Access denied: you are not assigned to that sport division.' };
      }
    }

    if (!payload.title || !payload.date || !payload.startTime || !payload.endTime || !payload.venue) {
      return { ok: false, error: 'Title, date, start time, end time, and venue are required.' };
    }
    if (payload.endTime <= payload.startTime) {
      return { ok: false, error: 'End time must be after start time.' };
    }
    const today = new Date().toISOString().split('T')[0];
    if (payload.date < today) {
      return { ok: false, error: 'Schedule date cannot be in the past.' };
    }

    return { ok: true, user: user, targetCatIds: targetCatIds, divisionId: resolvedDiv || 'All' };
  }

  function saveScheduleDraft(coachId, payload) {
    const val = validateSchedulePayload(coachId, payload);
    if (!val.ok) return val;

    const schedules = safeRead(KEYS.SCHEDULES, []);
    const nowIso = new Date().toISOString();
    const cat = window.VH.records.categories.get(val.targetCatIds[0]);
    const finalDiv = val.divisionId && val.divisionId !== 'All'
      ? val.divisionId
      : normDiv((cat && (cat.genderDivision || cat.gender)) || 'All');
    const sched = {
      id: makeId('sched'),
      authorCoachId: coachId,
      authorName: val.user.name,
      sportId: val.targetCatIds[0],
      categoryId: val.targetCatIds[0],
      divisionId: finalDiv,
      audiences: val.targetCatIds.map(cid => ({ categoryId: cid, divisionId: finalDiv })),
      type: payload.type === 'training' ? 'training' : 'practice',
      title: String(payload.title).trim(),
      venue: String(payload.venue).trim(),
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      notes: String(payload.notes || '').trim(),
      status: 'draft',
      publishedAt: null,
      version: 1,
      createdAt: nowIso,
      updatedAt: nowIso
    };
    schedules.unshift(sched);
    safeWrite(KEYS.SCHEDULES, schedules);
    window.VH.rbac.logAudit('create_schedule_draft', 'schedules', sched.id, null, { title: sched.title, categoryIds: val.targetCatIds, divisionId: finalDiv });
    return { ok: true, schedule: sched, overlaps: checkOverlaps(coachId, payload, sched.id) };
  }

  function queueDeliveriesForSchedule(sched, prefix) {
    const deliveries = safeRead(KEYS.DELIVERIES, []);
    const targetCatIds = new Set((sched.audiences || [{ categoryId: sched.categoryId }]).map(a => a.categoryId));
    const cat = window.VH.records.categories.get(sched.categoryId);
    const athletes = window.VH.records.athletes.list(a => {
      if (!targetCatIds.has(a.categoryId)) return false;
      const athCat = window.VH.records.categories.get(a.categoryId);
      const athDiv = resolveAthleteDivision(a, athCat);
      return divisionMatches(athDiv, sched.divisionId || 'All');
    });
    const catName = cat ? cat.name : sched.categoryId;
    const nowIso = new Date().toISOString();

    let createdCount = 0;
    athletes.forEach(ath => {
      const idemKey = sched.id + ':v' + sched.version + ':' + ath.id;
      if (deliveries.some(d => d.idempotencyKey === idemKey)) return;
      deliveries.unshift({
        id: makeId('deliv'),
        scheduleId: sched.id,
        version: sched.version,
        athleteId: ath.id,
        athleteName: (ath.firstName + ' ' + ath.lastName).trim(),
        idempotencyKey: idemKey,
        inAppState: 'unread',
        emailStatus: 'sent',
        emailSubject: buildEmailSubject(sched, catName, prefix),
        emailHtml: buildEmailHtml(sched, catName, sched.authorName, prefix),
        sentAt: nowIso,
        readAt: null
      });
      createdCount++;
    });

    safeWrite(KEYS.DELIVERIES, deliveries);
    return createdCount;
  }

  function buildScheduleRosterBreakdown(categoryIds, divisionId) {
    const targetCats = new Set(Array.isArray(categoryIds) ? categoryIds : [categoryIds]);
    const categories = window.VH.records && window.VH.records.categories ? window.VH.records.categories.list() : [];
    const availMap = safeRead(KEYS.AVAILABILITY, {});
    const today = new Date().toISOString().split('T')[0];

    const matchingAthletes = window.VH.records && window.VH.records.athletes
      ? window.VH.records.athletes.list(a => {
          if (!targetCats.has(a.categoryId)) return false;
          const athCat = categories.find(c => c.id === a.categoryId);
          const athDiv = resolveAthleteDivision(a, athCat);
          return divisionMatches(athDiv, divisionId || 'All');
        })
      : [];

    const joiningAthletes = [];
    const excludedAthletes = [];

    matchingAthletes.forEach(rawAth => {
      const ath = resolveExpiredSuspension(rawAth, today) || rawAth;
      const latestAvailMap = safeRead(KEYS.AVAILABILITY, {});
      const name = ((ath.firstName || '') + ' ' + (ath.lastName || '')).trim() || 'Student-Athlete';
      const rec = latestAvailMap[ath.id] || {};
      const clr = window.VH.services && window.VH.services.clearance
        ? window.VH.services.clearance.getClearance(ath, today)
        : { isCleared: ath.clearanceState === 'Cleared' && ath.status === 'Active', reasons: [] };
      const availStatus = rec.status || '';
      const isInjured = availStatus === 'Injured' || availStatus === 'Recovering' || ath.status === 'Injured';
      const isSuspended = ath.status === 'Suspended';
      const isTempUncleared = availStatus === 'Uncleared to play' || String(ath.clearanceState || '') === 'Temporarily Uncleared';

      if (clr.isCleared && !isInjured && !isSuspended && !isTempUncleared) {
        joiningAthletes.push({
          id: ath.id,
          name: name,
          jerseyNo: ath.jerseyNo || '',
          position: ath.position || 'Varsity'
        });
      } else {
        let exclusionCategory = 'clearance';
        let reason = '';
        if (isInjured) {
          exclusionCategory = 'injury';
          const injuryDetail = rec.injuryArea ? ` (${rec.injuryArea})` : '';
          const retDetail = (rec.expectedReturn || ath.injuredUntil) ? ` — Expected return: ${rec.expectedReturn || ath.injuredUntil}` : '';
          reason = `${availStatus || 'Injured'}${injuryDetail}${retDetail}`;
        } else if (isSuspended) {
          exclusionCategory = 'suspension';
          reason = 'Suspended (Disciplinary / Admin Review)';
        } else if (isTempUncleared) {
          exclusionCategory = 'clearance';
          reason = 'Temporarily Uncleared to Play';
        } else if (clr.reasons && clr.reasons.length > 0) {
          reason = clr.reasons[0];
        } else {
          reason = `Clearance: ${ath.clearanceState || 'Not Cleared'}`;
        }
        excludedAthletes.push({
          id: ath.id,
          name: name,
          jerseyNo: ath.jerseyNo || '',
          position: ath.position || 'Varsity',
          category: exclusionCategory,
          reason: reason
        });
      }
    });

    return { joiningAthletes: joiningAthletes, excludedAthletes: excludedAthletes, total: matchingAthletes.length };
  }

  function submitScheduleForApproval(coachId, scheduleIdOrPayload) {
    const user = window.VH.rbac ? window.VH.rbac.getUserById(coachId) : null;
    if (!user || user.role !== 'coach' || user.status !== 'active') {
      return { ok: false, error: 'Active coach account required.' };
    }
    if (user.coachRank === 'assistant') {
      return { ok: false, error: 'Assistant coaches may save drafts; only Head Coaches can request Admin schedule approval.' };
    }

    let schedules = safeRead(KEYS.SCHEDULES, []);
    let sched = null;
    let overlaps = [];

    if (typeof scheduleIdOrPayload === 'string') {
      sched = schedules.find(s => s.id === scheduleIdOrPayload);
      if (!sched) return { ok: false, error: 'Schedule not found.' };
      if (sched.authorCoachId !== coachId && !window.VH.rbac.canCoachAccessTeam(coachId, sched.categoryId, sched.divisionId)) {
        return { ok: false, error: 'Access denied for this schedule.' };
      }
      if (sched.status === 'published') {
        const queued = queueDeliveriesForSchedule(sched, '');
        return { ok: true, schedule: sched, deliveredCount: queued, overlaps: [], pendingApproval: false };
      }
      if (sched.status === 'pending_approval') {
        return { ok: false, error: 'This schedule has already been sent to the Admin Mailbox for approval.' };
      }
      overlaps = checkOverlaps(coachId, { categoryIds: (sched.audiences || []).map(a => a.categoryId), date: sched.date, startTime: sched.startTime, endTime: sched.endTime }, sched.id);
    } else {
      const draftRes = saveScheduleDraft(coachId, scheduleIdOrPayload);
      if (!draftRes.ok) return draftRes;
      schedules = safeRead(KEYS.SCHEDULES, []);
      sched = schedules.find(s => s.id === draftRes.schedule.id);
      overlaps = draftRes.overlaps || [];
    }

    const catIds = (sched.audiences || [{ categoryId: sched.categoryId }]).map(a => a.categoryId);
    const cat = window.VH.records.categories.get(sched.categoryId);
    const breakdown = buildScheduleRosterBreakdown(catIds, sched.divisionId || 'All');
    const nowIso = new Date().toISOString();

    const reports = safeRead(KEYS.COACH_REPORTS, []);
    const report = {
      id: makeId('creq'),
      kind: 'schedule_approval',
      scheduleId: sched.id,
      coachId: coachId,
      coachName: user.name || 'Coaching Staff',
      categoryId: sched.categoryId,
      categoryName: cat ? cat.name : sched.categoryId,
      divisionId: sched.divisionId || 'All',
      trainingSummary: {
        title: sched.title,
        type: sched.type,
        date: sched.date,
        startTime: sched.startTime,
        endTime: sched.endTime,
        venue: sched.venue,
        notes: sched.notes || '',
        manilaWhen: formatManilaDateTime(sched.date, sched.startTime)
      },
      joiningAthletes: breakdown.joiningAthletes,
      excludedAthletes: breakdown.excludedAthletes,
      status: 'pending',
      unreadByAdmin: true,
      unreadByCoach: false,
      decision: null,
      adminResponse: '',
      approvedBy: null,
      approvedByLabel: '',
      createdAt: nowIso,
      reviewedAt: null
    };

    sched.status = 'pending_approval';
    sched.approvalStatus = 'pending';
    sched.approvalRequestId = report.id;
    sched.approvedBy = null;
    sched.approvedByLabel = '';
    sched.adminNote = '';
    sched.updatedAt = nowIso;

    reports.unshift(report);
    safeWrite(KEYS.SCHEDULES, schedules);
    safeWrite(KEYS.COACH_REPORTS, reports);

    window.VH.rbac.logAudit('request_schedule_approval', 'schedules', sched.id, { status: 'draft' }, {
      status: 'pending_approval',
      reportId: report.id,
      joiningCount: breakdown.joiningAthletes.length,
      excludedCount: breakdown.excludedAthletes.length
    });
    return {
      ok: true,
      pendingApproval: true,
      schedule: sched,
      report: report,
      deliveredCount: 0,
      overlaps: overlaps
    };
  }

  function publishSchedule(coachId, scheduleIdOrPayload) {
    return submitScheduleForApproval(coachId, scheduleIdOrPayload);
  }

  function editPublishedSchedule(coachId, scheduleId, patch) {
    const schedules = safeRead(KEYS.SCHEDULES, []);
    const sched = schedules.find(s => s.id === scheduleId);
    if (!sched) return { ok: false, error: 'Schedule not found.' };
    if (!window.VH.rbac.canCoachAccessTeam(coachId, sched.categoryId, sched.divisionId)) {
      return { ok: false, error: 'Access denied.' };
    }
    const before = Object.assign({}, sched);
    sched.title = patch.title ? String(patch.title).trim() : sched.title;
    sched.venue = patch.venue ? String(patch.venue).trim() : sched.venue;
    sched.date = patch.date || sched.date;
    sched.startTime = patch.startTime || sched.startTime;
    sched.endTime = patch.endTime || sched.endTime;
    sched.notes = patch.notes !== undefined ? String(patch.notes).trim() : sched.notes;
    if (sched.endTime <= sched.startTime) return { ok: false, error: 'End time must be after start time.' };
    sched.version = (sched.version || 1) + 1;
    sched.updatedAt = new Date().toISOString();
    safeWrite(KEYS.SCHEDULES, schedules);

    let deliveredCount = 0;
    if (sched.status === 'published') {
      deliveredCount = queueDeliveriesForSchedule(sched, 'Updated');
    }
    window.VH.rbac.logAudit('edit_schedule', 'schedules', sched.id, before, { version: sched.version, title: sched.title });
    return { ok: true, schedule: sched, deliveredCount: deliveredCount };
  }

  function cancelSchedule(coachId, scheduleId, reason) {
    const schedules = safeRead(KEYS.SCHEDULES, []);
    const sched = schedules.find(s => s.id === scheduleId);
    if (!sched) return { ok: false, error: 'Schedule not found.' };
    if (!window.VH.rbac.canCoachAccessTeam(coachId, sched.categoryId, sched.divisionId)) {
      return { ok: false, error: 'Access denied.' };
    }
    const before = { status: sched.status, version: sched.version };
    sched.status = 'cancelled';
    sched.cancelReason = String(reason || 'Cancelled by coaching staff').trim();
    sched.version = (sched.version || 1) + 1;
    sched.updatedAt = new Date().toISOString();
    safeWrite(KEYS.SCHEDULES, schedules);

    const deliveredCount = queueDeliveriesForSchedule(sched, 'Cancelled');
    window.VH.rbac.logAudit('cancel_schedule', 'schedules', sched.id, before, { status: 'cancelled', version: sched.version });
    return { ok: true, schedule: sched, deliveredCount: deliveredCount };
  }

  function getCoachSchedules(coachId) {
    const assignments = window.VH.rbac ? window.VH.rbac.getCoachAssignments(coachId) : [];
    const catIds = new Set(assignments.map(a => a.categoryId));
    return safeRead(KEYS.SCHEDULES, []).filter(s => {
      if (s.status === 'draft') return s.authorCoachId === coachId;
      const sCats = s.audiences ? s.audiences.map(a => a.categoryId) : [s.categoryId];
      return sCats.some(cid => catIds.has(cid)) || s.authorCoachId === coachId;
    });
  }

  function getScheduleDeliveryStats(coachId, scheduleId) {
    const sched = safeRead(KEYS.SCHEDULES, []).find(s => s.id === scheduleId);
    if (!sched || (!window.VH.rbac.canCoachAccessTeam(coachId, sched.categoryId, sched.divisionId) && sched.authorCoachId !== coachId)) {
      return null;
    }
    const list = safeRead(KEYS.DELIVERIES, []).filter(d => d.scheduleId === scheduleId && d.version === sched.version);
    return {
      total: list.length,
      sent: list.filter(d => d.emailStatus === 'sent').length,
      failed: list.filter(d => d.emailStatus === 'failed' || d.emailStatus === 'bounced').length,
      read: list.filter(d => d.inAppState === 'read').length,
      deliveries: list
    };
  }

  function resendFailedDeliveries(coachId, scheduleId) {
    const deliveries = safeRead(KEYS.DELIVERIES, []);
    let resent = 0;
    deliveries.forEach(d => {
      if (d.scheduleId === scheduleId && (d.emailStatus === 'failed' || d.emailStatus === 'bounced')) {
        d.emailStatus = 'sent';
        d.sentAt = new Date().toISOString();
        resent++;
      }
    });
    safeWrite(KEYS.DELIVERIES, deliveries);
    window.VH.rbac.logAudit('resend_failed_emails', 'schedules', scheduleId, null, { resent: resent });
    return resent;
  }

  function getAthleteSchedules(athleteId) {
    const athlete = window.VH.records && window.VH.records.athletes ? window.VH.records.athletes.get(athleteId) : null;
    if (!athlete) return [];
    const schedules = safeRead(KEYS.SCHEDULES, []).filter(s => s.status === 'published' || s.status === 'cancelled');
    const deliveries = safeRead(KEYS.DELIVERIES, []).filter(d => d.athleteId === athleteId);
    const categories = window.VH.records.categories ? window.VH.records.categories.list() : [];
    const athCat = categories.find(c => c.id === athlete.categoryId);
    const athDiv = resolveAthleteDivision(athlete, athCat);

    const matched = schedules.filter(s => {
      const sCats = s.audiences ? s.audiences.map(a => a.categoryId) : [s.categoryId];
      if (!sCats.includes(athlete.categoryId)) return false;
      return divisionMatches(athDiv, s.divisionId || 'All');
    });

    return matched.map(s => {
      const latestDeliv = deliveries.find(d => d.scheduleId === s.id && d.version === s.version) || deliveries.find(d => d.scheduleId === s.id) || null;
      const cat = categories.find(c => c.id === s.categoryId);
      return Object.assign({}, s, {
        sportName: cat ? cat.name : s.categoryId,
        deliveryId: latestDeliv ? latestDeliv.id : null,
        inAppState: latestDeliv ? latestDeliv.inAppState : 'unread',
        readAt: latestDeliv ? latestDeliv.readAt : null,
        manilaWhen: formatManilaDateTime(s.date, s.startTime)
      });
    }).sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  function markDeliveryRead(scheduleId, athleteId) {
    const deliveries = safeRead(KEYS.DELIVERIES, []);
    let updated = false;
    deliveries.forEach(d => {
      if (d.scheduleId === scheduleId && d.athleteId === athleteId && d.inAppState !== 'read') {
        d.inAppState = 'read';
        d.readAt = new Date().toISOString();
        updated = true;
      }
    });
    if (updated) safeWrite(KEYS.DELIVERIES, deliveries);
    return updated;
  }

  function syncClearanceToAvailability(athleteOrId, sourceLabel) {
    const ath = typeof athleteOrId === 'string'
      ? (window.VH.records && window.VH.records.athletes ? window.VH.records.athletes.get(athleteOrId) : null)
      : athleteOrId;
    if (!ath || !ath.id) return false;
    const today = new Date().toISOString().split('T')[0];
    const clr = (window.VH.services && window.VH.services.clearance)
      ? window.VH.services.clearance.getClearance(ath, today)
      : { isCleared: ath.clearanceState === 'Cleared' && ath.status === 'Active' };

    const availMap = safeRead(KEYS.AVAILABILITY, {});
    const prev = availMap[ath.id] || {};
    const nowIso = new Date().toISOString();

    if (clr.isCleared) {
      availMap[ath.id] = Object.assign({}, prev, {
        status: 'Cleared to play',
        injuryArea: '',
        injuryType: '',
        injuryReportedAt: '',
        expectedReturn: '',
        returnToPlayStage: 'cleared',
        eligibilityDocsComplete: true,
        updatedByName: sourceLabel || 'Admin Clearance Approval',
        updatedAt: nowIso
      });
    } else {
      availMap[ath.id] = Object.assign({}, prev, {
        status: ath.status === 'Injured' ? 'Injured' : 'Uncleared to play',
        returnToPlayStage: 'rest',
        eligibilityDocsComplete: false,
        updatedByName: sourceLabel || 'Clearance Sync',
        updatedAt: nowIso
      });
    }
    safeWrite(KEYS.AVAILABILITY, availMap);
    return true;
  }

  // --- Athlete Availability & Health Board ---
  function getTeamAvailabilityBoard(coachId) {
    const athletes = getAssignedAthletes(coachId);
    const today = new Date().toISOString().split('T')[0];

    window.VH.rbac.logAudit('view_team_availability', 'athlete_availability', coachId, null, { athleteCount: athletes.length });

    let availDirty = false;
    const availMapLatest = safeRead(KEYS.AVAILABILITY, {});

    const board = athletes.map(rawAth => {
      const ath = resolveExpiredSuspension(rawAth, today) || rawAth;
      const rec = availMapLatest[ath.id] || {};
      const clr = window.VH.services && window.VH.services.clearance
        ? window.VH.services.clearance.getClearance(ath, today)
        : { isCleared: ath.clearanceState === 'Cleared', status: ath.clearanceState || 'Unverified', daysRemaining: 0, renewSoon: false };
      const defaultStatus = clr.isCleared ? 'Cleared to play' : (ath.status === 'Injured' ? 'Injured' : 'Uncleared to play');

      let resolvedStatus = rec.status || defaultStatus;
      const clearedAtStamp = ath.clearedTimestamp || (ath.clearedAt ? ath.clearedAt + 'T23:59:59Z' : '') || '';
      if (clr.isCleared) {
        const isStaleHold = resolvedStatus === 'Uncleared to play' ||
          resolvedStatus === 'Suspended' ||
          ((resolvedStatus === 'Injured' || resolvedStatus === 'Recovering') &&
            Boolean(clr.suspensionAutoCleared || (clearedAtStamp && (!rec.updatedAt || rec.updatedAt <= clearedAtStamp))));
        if (isStaleHold) {
          resolvedStatus = 'Cleared to play';
          availMapLatest[ath.id] = Object.assign({}, rec, {
            status: 'Cleared to play',
            injuryArea: '',
            injuryType: '',
            expectedReturn: '',
            returnToPlayStage: 'cleared',
            eligibilityDocsComplete: true,
            updatedByName: clr.suspensionAutoCleared ? 'System Auto-Clearance' : 'Admin Clearance Sync',
            updatedAt: new Date().toISOString()
          });
          availDirty = true;
        }
      } else if (resolvedStatus === 'Cleared to play' || resolvedStatus === 'Cleared with restrictions') {
        resolvedStatus = ath.status === 'Injured' ? 'Injured' : 'Uncleared to play';
      }

      const activeRec = availMapLatest[ath.id] || rec;
      return {
        athlete: ath,
        availabilityStatus: resolvedStatus,
        injuryArea: activeRec.injuryArea || '',
        injuryType: activeRec.injuryType || '',
        injuryReportedAt: activeRec.injuryReportedAt || '',
        expectedReturn: activeRec.expectedReturn || ath.injuredUntil || '',
        returnToPlayStage: activeRec.returnToPlayStage || (clr.isCleared ? 'cleared' : 'rest'),
        clearanceOnFile: clr.isCleared,
        clearanceExpiresOn: ath.validUntil || '',
        renewSoon: clr.renewSoon || false,
        attendance: activeRec.attendance || { present: 0, absent: 0, excused: 0 },
        eligibilityDocsComplete: clr.isCleared,
        updatedByName: activeRec.updatedByName || 'Initial Seed',
        updatedAt: activeRec.updatedAt || null
      };
    });

    if (availDirty) {
      safeWrite(KEYS.AVAILABILITY, availMapLatest);
    }
    return board;
  }

  function updateAthleteAvailability(coachId, athleteId, patch) {
    const ath = window.VH.records.athletes.get(athleteId);
    if (!ath) return { ok: false, error: 'Athlete not found.' };
    const cat = window.VH.records.categories ? window.VH.records.categories.get(ath.categoryId) : null;
    const athDiv = resolveAthleteDivision(ath, cat);
    if (!window.VH.rbac.canCoachAccessTeam(coachId, ath.categoryId, athDiv)) {
      window.VH.rbac.logAudit('unauthorized_health_update', 'athlete_availability', athleteId, null, { coachId: coachId });
      return { ok: false, error: 'Access denied: athlete is outside your assigned sport division.' };
    }
    const newStatus = patch.status || 'Uncleared to play';
    const note = String(patch.note || '').trim();
    if (newStatus === 'Cleared to play' && !note && ath.clearanceState !== 'Cleared') {
      return { ok: false, error: 'Moving an athlete to Cleared to play requires a clearance note or medical clearance on file.' };
    }

    const user = window.VH.rbac.getUserById(coachId);
    const availMap = safeRead(KEYS.AVAILABILITY, {});
    const prev = availMap[athleteId] || { status: ath.clearanceState === 'Cleared' ? 'Cleared to play' : 'Uncleared to play' };
    const nowIso = new Date().toISOString();

    availMap[athleteId] = Object.assign({}, prev, {
      status: newStatus,
      injuryArea: (newStatus === 'Injured' || newStatus === 'Recovering') ? (patch.injuryArea || '') : '',
      injuryType: (newStatus === 'Injured' || newStatus === 'Recovering') ? (patch.injuryType || '') : '',
      injuryReportedAt: (newStatus === 'Injured' || newStatus === 'Recovering') ? (patch.injuryReportedAt || nowIso.split('T')[0]) : '',
      expectedReturn: (newStatus === 'Injured' || newStatus === 'Recovering') ? (patch.expectedReturn || '') : '',
      returnToPlayStage: patch.returnToPlayStage || prev.returnToPlayStage || 'rest',
      eligibilityDocsComplete: patch.eligibilityDocsComplete !== undefined ? Boolean(patch.eligibilityDocsComplete) : (prev.eligibilityDocsComplete !== false),
      updatedBy: coachId,
      updatedByName: user ? user.name : 'Coach',
      updatedAt: nowIso
    });
    safeWrite(KEYS.AVAILABILITY, availMap);

    const hist = safeRead(KEYS.AVAILABILITY_HIST, []);
    hist.unshift({
      id: makeId('avh'),
      athleteId: athleteId,
      oldStatus: prev.status,
      newStatus: newStatus,
      changedBy: coachId,
      changedByName: user ? user.name : 'Coach',
      changedAt: nowIso,
      note: note
    });
    safeWrite(KEYS.AVAILABILITY_HIST, hist);
    window.VH.rbac.logAudit('update_availability', 'athlete_availability', athleteId, { status: prev.status }, { status: newStatus, note: note });
    return { ok: true, record: availMap[athleteId] };
  }

  function recordAttendance(coachId, athleteId, attendanceType) {
    const ath = window.VH.records.athletes.get(athleteId);
    const cat = ath && window.VH.records.categories ? window.VH.records.categories.get(ath.categoryId) : null;
    const athDiv = ath ? resolveAthleteDivision(ath, cat) : null;
    if (!ath || !window.VH.rbac.canCoachAccessTeam(coachId, ath.categoryId, athDiv)) {
      return { ok: false, error: 'Access denied.' };
    }
    const availMap = safeRead(KEYS.AVAILABILITY, {});
    const cur = availMap[athleteId] || {};
    const att = Object.assign({ present: 0, absent: 0, excused: 0 }, cur.attendance || {});
    if (attendanceType === 'present') att.present += 1;
    else if (attendanceType === 'absent') att.absent += 1;
    else if (attendanceType === 'excused') att.excused += 1;
    cur.attendance = att;
    cur.updatedAt = new Date().toISOString();
    availMap[athleteId] = cur;
    safeWrite(KEYS.AVAILABILITY, availMap);
    return { ok: true, attendance: att };
  }

  function getAvailabilityHistory(coachId, athleteId) {
    const ath = window.VH.records.athletes.get(athleteId);
    const cat = ath && window.VH.records.categories ? window.VH.records.categories.get(ath.categoryId) : null;
    const athDiv = ath ? resolveAthleteDivision(ath, cat) : null;
    if (!ath || !window.VH.rbac.canCoachAccessTeam(coachId, ath.categoryId, athDiv)) return [];
    window.VH.rbac.logAudit('view_availability_history', 'availability_history', athleteId, null, null);
    return safeRead(KEYS.AVAILABILITY_HIST, []).filter(h => h.athleteId === athleteId);
  }

  function getAdminTeamAvailabilityCounts() {
    const categories = window.VH.records.categories ? window.VH.records.categories.list() : [];
    const athletes = window.VH.records.athletes ? window.VH.records.athletes.list() : [];
    const availMap = safeRead(KEYS.AVAILABILITY, {});
    return categories.map(cat => {
      const catAth = athletes.filter(a => a.categoryId === cat.id);
      let cleared = 0;
      catAth.forEach(a => {
        const st = availMap[a.id] ? availMap[a.id].status : (a.clearanceState === 'Cleared' ? 'Cleared to play' : 'Uncleared to play');
        if (st === 'Cleared to play' || st === 'Cleared with restrictions') cleared++;
      });
      return { categoryId: cat.id, categoryName: cat.name, total: catAth.length, available: cleared, unavailable: catAth.length - cleared };
    });
  }

  // --- Coach-Athlete Messaging (Admin Blocked) ---
  function sendCoachMessage(senderRole, senderId, coachId, athleteId, body) {
    if (senderRole === 'admin') {
      return { ok: false, error: 'Admin cannot participate in coach-athlete message threads.' };
    }
    const text = String(body || '').trim();
    if (!text) return { ok: false, error: 'Message cannot be empty.' };
    const ath = window.VH.records.athletes.get(athleteId);
    const cat = ath && window.VH.records.categories ? window.VH.records.categories.get(ath.categoryId) : null;
    const athDiv = ath ? resolveAthleteDivision(ath, cat) : null;
    if (!ath || !window.VH.rbac.canCoachAccessTeam(coachId, ath.categoryId, athDiv)) {
      window.VH.rbac.logAudit('unauthorized_message_pair', 'coach_messages', athleteId, null, { coachId: coachId });
      return { ok: false, error: 'Messaging is allowed only between assigned coaches and athletes in their division.' };
    }

    const coachUser = window.VH.rbac.getUserById(coachId);
    const msgs = safeRead(KEYS.MESSAGES, []);
    const msg = {
      id: makeId('cmsg'),
      conversationId: coachId + '__' + athleteId,
      coachId: coachId,
      coachName: coachUser ? coachUser.name : 'Coach',
      athleteId: athleteId,
      athleteName: (ath.firstName + ' ' + ath.lastName).trim(),
      senderId: senderId,
      senderRole: senderRole,
      body: text,
      sentAt: new Date().toISOString(),
      readAt: null
    };
    msgs.unshift(msg);
    safeWrite(KEYS.MESSAGES, msgs);
    window.VH.rbac.logAudit('send_coach_message', 'coach_messages', msg.id, null, { conversationId: msg.conversationId });
    return { ok: true, message: msg };
  }

  function broadcastToAssignedTeam(coachId, categoryId, body, divisionId) {
    const assignments = window.VH.rbac.getCoachAssignments(coachId).filter(a => a.categoryId === categoryId);
    const targetDiv = divisionId || (assignments[0] && assignments[0].divisionId) || 'All';
    if (!window.VH.rbac.canCoachAccessTeam(coachId, categoryId, targetDiv)) {
      return { ok: false, error: 'Access denied: you are not assigned to this team division.' };
    }
    const cat = window.VH.records.categories ? window.VH.records.categories.get(categoryId) : null;
    const athletes = window.VH.records.athletes.list(a => {
      if (a.categoryId !== categoryId) return false;
      return divisionMatches(resolveAthleteDivision(a, cat), targetDiv);
    });
    let sentCount = 0;
    athletes.forEach(ath => {
      const r = sendCoachMessage('coach', coachId, coachId, ath.id, body);
      if (r.ok) sentCount++;
    });
    return { ok: true, sentCount: sentCount };
  }

  function getMessagesForCoach(coachId, requesterRole) {
    if (requesterRole === 'admin') return [];
    const allowedIds = new Set(getAssignedAthletes(coachId).map(a => a.id));
    return safeRead(KEYS.MESSAGES, []).filter(m => m.coachId === coachId && allowedIds.has(m.athleteId));
  }

  function getMessagesForAthlete(athleteId, requesterRole) {
    if (requesterRole === 'admin') return [];
    return safeRead(KEYS.MESSAGES, []).filter(m => m.athleteId === athleteId);
  }

  // --- Admin Announcements to Coaches ---
  function sendAnnouncement(adminId, payload) {
    const actor = window.VH.auth ? window.VH.auth.getUser() : null;
    if (!actor || actor.role !== 'admin') {
      return { ok: false, error: 'Only Admin can send coach announcements.' };
    }
    const title = String(payload && payload.title || '').trim();
    const body = String(payload && payload.body || '').trim();
    if (!title || !body) return { ok: false, error: 'Title and message body are required.' };

    const list = safeRead(KEYS.ANNOUNCEMENTS, []);
    const ann = {
      id: makeId('ann'),
      adminId: adminId || actor.userId || actor.username,
      adminName: actor.fullName || 'Athletic Admin',
      audience: payload.audience || 'all',
      title: title,
      body: body,
      priority: payload.priority === 'urgent' ? 'urgent' : 'normal',
      ackRequired: Boolean(payload.ackRequired),
      createdAt: new Date().toISOString()
    };
    list.unshift(ann);
    safeWrite(KEYS.ANNOUNCEMENTS, list);
    window.VH.rbac.logAudit('send_announcement', 'announcements', ann.id, null, { title: ann.title, audience: ann.audience });
    return { ok: true, announcement: ann };
  }

  function getAnnouncementsForCoach(coachId) {
    const assignments = window.VH.rbac ? window.VH.rbac.getCoachAssignments(coachId) : [];
    const catIds = new Set(assignments.map(a => a.categoryId));
    const receipts = safeRead(KEYS.RECEIPTS, []).filter(r => r.coachId === coachId);
    return safeRead(KEYS.ANNOUNCEMENTS, [])
      .filter(a => a.audience === 'all' || catIds.has(a.audience))
      .map(a => {
        const rec = receipts.find(r => r.announcementId === a.id);
        return Object.assign({}, a, {
          acknowledgedAt: rec ? rec.acknowledgedAt : null
        });
      });
  }

  function acknowledgeAnnouncement(coachId, announcementId) {
    const receipts = safeRead(KEYS.RECEIPTS, []);
    if (receipts.some(r => r.announcementId === announcementId && r.coachId === coachId)) return true;
    receipts.push({
      announcementId: announcementId,
      coachId: coachId,
      readAt: new Date().toISOString(),
      acknowledgedAt: new Date().toISOString()
    });
    safeWrite(KEYS.RECEIPTS, receipts);
    window.VH.rbac.logAudit('ack_announcement', 'announcement_receipts', announcementId, null, { coachId: coachId });
    return true;
  }

  function getAdminAnnouncements() {
    const receipts = safeRead(KEYS.RECEIPTS, []);
    return safeRead(KEYS.ANNOUNCEMENTS, []).map(a => Object.assign({}, a, {
      ackCount: receipts.filter(r => r.announcementId === a.id && r.acknowledgedAt).length
    }));
  }

  // --- Coach Reporting System & Admin Approval Workflow ---
  function submitAthleteReport(coachId, payload) {
    const user = window.VH.rbac ? window.VH.rbac.getUserById(coachId) : null;
    if (!user || user.role !== 'coach' || user.status !== 'active') {
      return { ok: false, error: 'Active coach account required.' };
    }
    const athleteId = payload && payload.athleteId ? String(payload.athleteId).trim() : '';
    const ath = window.VH.records && window.VH.records.athletes ? window.VH.records.athletes.get(athleteId) : null;
    if (!ath) return { ok: false, error: 'Selected student-athlete was not found.' };

    const cat = window.VH.records.categories ? window.VH.records.categories.get(ath.categoryId) : null;
    const athDiv = resolveAthleteDivision(ath, cat);
    if (!window.VH.rbac.canCoachAccessTeam(coachId, ath.categoryId, athDiv)) {
      return { ok: false, error: 'Access denied: athlete is outside your assigned sport division.' };
    }

    const reportType = payload.reportType === 'injury' ? 'injury' : 'rule_violation';
    const requestedAction = payload.requestedAction === 'suspension'
      ? 'suspension'
      : (reportType === 'injury' && payload.requestedAction !== 'temp_uncleared' ? 'injured_reserve' : 'temp_uncleared');
    const reason = String(payload.reason || '').trim();
    const injuryArea = String(payload.injuryArea || '').trim();
    const expectedReturn = String(payload.expectedReturn || '').trim();
    const rawDays = payload && payload.suspensionDays !== undefined ? parseInt(payload.suspensionDays, 10) : 7;
    const suspensionDays = requestedAction === 'suspension' ? (isNaN(rawDays) ? 0 : rawDays) : 0;

    if (!reason) {
      return { ok: false, error: 'Please describe the injury or rule violation details.' };
    }
    if (requestedAction === 'suspension' && suspensionDays < 1) {
      return { ok: false, error: 'Please enter a valid suspension duration (minimum 1 day).' };
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const predictedEndsOn = requestedAction === 'suspension' ? addDaysIso(todayStr, suspensionDays) : '';

    const actionLabels = {
      injured_reserve: 'Injury Report (Temporarily Uncleared / Injured Reserve)',
      temp_uncleared: 'Request Temporarily Uncleared to Play',
      suspension: `Request Student Suspension (${suspensionDays} day${suspensionDays === 1 ? '' : 's'})`
    };
    const nowIso = new Date().toISOString();
    let immediateApplied = false;

    if (reportType === 'injury') {
      const availRes = updateAthleteAvailability(coachId, ath.id, {
        status: 'Injured',
        injuryArea: injuryArea || 'Reported Injury',
        expectedReturn: expectedReturn,
        note: 'Coach Immediate Injury Report: ' + reason
      });
      immediateApplied = Boolean(availRes && availRes.ok);
    }

    const reports = safeRead(KEYS.COACH_REPORTS, []);
    const report = {
      id: makeId('crep'),
      kind: 'athlete_report',
      reportType: reportType,
      requestedAction: requestedAction,
      requestedStatusLabel: actionLabels[requestedAction] || 'Admin Review Requested',
      suspensionDays: suspensionDays,
      suspendedUntil: predictedEndsOn,
      coachId: coachId,
      coachName: user.name || 'Coaching Staff',
      athleteId: ath.id,
      athleteName: ((ath.firstName || '') + ' ' + (ath.lastName || '')).trim(),
      jerseyNo: ath.jerseyNo || '',
      categoryId: ath.categoryId || '',
      categoryName: cat ? cat.name : (ath.categoryId || 'Varsity'),
      divisionId: athDiv,
      reason: reason,
      injuryArea: injuryArea,
      expectedReturn: expectedReturn,
      immediateEffectApplied: immediateApplied,
      status: 'pending',
      unreadByAdmin: true,
      unreadByCoach: false,
      decision: null,
      adminResponse: '',
      approvedBy: null,
      approvedByLabel: '',
      createdAt: nowIso,
      reviewedAt: null
    };
    reports.unshift(report);
    safeWrite(KEYS.COACH_REPORTS, reports);

    window.VH.rbac.logAudit('submit_athlete_report', 'coach_reports', report.id, null, {
      athleteId: ath.id,
      reportType: reportType,
      requestedAction: requestedAction
    });
    return { ok: true, report: report, immediateApplied: immediateApplied };
  }

  function getAdminCoachReports() {
    return safeRead(KEYS.COACH_REPORTS, []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function getCoachReportsForCoach(coachId) {
    if (!coachId) return [];
    const assignments = window.VH.rbac ? window.VH.rbac.getCoachAssignments(coachId) : [];
    const catIds = new Set(assignments.map(a => a.categoryId));
    return safeRead(KEYS.COACH_REPORTS, [])
      .filter(r => r.coachId === coachId || catIds.has(r.categoryId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function getUnreadAdminReportCount() {
    return safeRead(KEYS.COACH_REPORTS, []).filter(r => r.unreadByAdmin).length;
  }

  function getUnreadCoachReportCount(coachId) {
    return getCoachReportsForCoach(coachId).filter(r => r.unreadByCoach).length;
  }

  function markAdminCoachReportRead(reportId) {
    const reports = safeRead(KEYS.COACH_REPORTS, []);
    const rec = reports.find(r => r.id === reportId);
    if (!rec) return null;
    if (rec.unreadByAdmin) {
      rec.unreadByAdmin = false;
      safeWrite(KEYS.COACH_REPORTS, reports);
    }
    return rec;
  }

  function markCoachReportRead(reportId) {
    const reports = safeRead(KEYS.COACH_REPORTS, []);
    const rec = reports.find(r => r.id === reportId);
    if (!rec) return null;
    if (rec.unreadByCoach) {
      rec.unreadByCoach = false;
      safeWrite(KEYS.COACH_REPORTS, reports);
    }
    return rec;
  }

  function pushStudentMailboxNotice(athleteId, subject, body, decision, reviewedBy) {
    if (!athleteId) return;
    try {
      const mailboxKey = (window.VH.clearanceRequests && window.VH.clearanceRequests.MAILBOX_KEY) || 'vh.v1.mailbox_messages';
      const msgs = safeRead(mailboxKey, []);
      msgs.unshift({
        id: makeId('cmsg'),
        requestId: makeId('cref'),
        to: athleteId,
        from: reviewedBy || 'Admin & Sports Director',
        subject: subject,
        body: body,
        decision: decision || 'approved',
        createdAt: new Date().toISOString(),
        read: false
      });
      safeWrite(mailboxKey, msgs);
    } catch (e) {}
  }

  function reviewCoachReport(reportId, decision, adminComment) {
    const actor = window.VH.auth ? window.VH.auth.getUser() : null;
    if (!actor || actor.role !== 'admin') {
      return { ok: false, error: 'Only Admin or Sports Director can approve or decline coach requests.' };
    }
    if (decision !== 'approved' && decision !== 'declined') {
      return { ok: false, error: 'Decision must be approved or declined.' };
    }

    const reports = safeRead(KEYS.COACH_REPORTS, []);
    const idx = reports.findIndex(r => r.id === reportId);
    if (idx === -1) return { ok: false, error: 'Coach request record not found.' };
    const rec = reports[idx];
    if (rec.reviewedAt) {
      return { ok: false, error: 'This request has already been reviewed.' };
    }

    const nowIso = new Date().toISOString();
    const reviewerName = actor.fullName || 'Athletic Admin';
    const isApproved = decision === 'approved';
    const commentClean = String(adminComment || '').trim();

    rec.status = decision;
    rec.decision = decision;
    rec.reviewedAt = nowIso;
    rec.approvedBy = reviewerName;
    rec.approvedByLabel = isApproved ? 'Approved by Admin and Sports Director' : 'Declined by Admin & Sports Director';
    rec.unreadByAdmin = false;
    rec.unreadByCoach = true;

    let deliveredCount = 0;
    let updatedSched = null;

    if (rec.kind === 'schedule_approval') {
      const schedules = safeRead(KEYS.SCHEDULES, []);
      const sIdx = schedules.findIndex(s => s.id === rec.scheduleId);
      if (isApproved) {
        rec.adminResponse = commentClean || 'Approved by Admin and Sports Director. Training schedule is now published to the Coach and Student-Athlete Portals.';
        if (sIdx !== -1) {
          schedules[sIdx].status = 'published';
          schedules[sIdx].approvalStatus = 'approved';
          schedules[sIdx].approvedBy = reviewerName;
          schedules[sIdx].approvedByLabel = 'Approved by Admin and Sports Director';
          schedules[sIdx].approvedAt = nowIso;
          schedules[sIdx].publishedAt = nowIso;
          schedules[sIdx].adminNote = rec.adminResponse;
          schedules[sIdx].updatedAt = nowIso;
          updatedSched = schedules[sIdx];
          safeWrite(KEYS.SCHEDULES, schedules);
          deliveredCount = queueDeliveriesForSchedule(updatedSched, '');
        }
      } else {
        rec.adminResponse = commentClean || 'Schedule approval declined by Admin. Please review notes and revise.';
        if (sIdx !== -1) {
          schedules[sIdx].status = 'declined';
          schedules[sIdx].approvalStatus = 'declined';
          schedules[sIdx].approvedBy = reviewerName;
          schedules[sIdx].approvedByLabel = 'Declined by Admin';
          schedules[sIdx].adminNote = rec.adminResponse;
          schedules[sIdx].updatedAt = nowIso;
          updatedSched = schedules[sIdx];
          safeWrite(KEYS.SCHEDULES, schedules);
        }
      }
      safeWrite(KEYS.COACH_REPORTS, reports);
      window.VH.rbac.logAudit('review_schedule_approval', 'coach_reports', rec.id, { status: 'pending' }, {
        decision: decision,
        scheduleId: rec.scheduleId,
        deliveredCount: deliveredCount
      });
      return { ok: true, report: rec, schedule: updatedSched, deliveredCount: deliveredCount };
    }

    // Athlete Injury / Suspension / Temp Uncleared Report
    if (isApproved) {
      rec.adminResponse = commentClean || `Approved by Admin and Sports Director (${rec.requestedStatusLabel}).`;
      const ath = window.VH.records && window.VH.records.athletes ? window.VH.records.athletes.get(rec.athleteId) : null;
      if (ath) {
        if (rec.requestedAction === 'suspension') {
          const days = (Number(rec.suspensionDays) > 0) ? Number(rec.suspensionDays) : 7;
          const n = new Date();
          const todayStr = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
          const suspendedUntil = addDaysIso(todayStr, days);
          rec.suspensionDays = days;
          rec.suspendedUntil = suspendedUntil;
          rec.adminResponse = commentClean || `Approved by Admin and Sports Director: Suspended for ${days} day(s). Automatically cleared to play on ${suspendedUntil}.`;
          window.VH.records.athletes.update(ath.id, {
            status: 'Suspended',
            suspendedAt: todayStr,
            suspendedUntil: suspendedUntil,
            suspensionDays: days,
            suspensionReason: rec.reason,
            preSuspensionValidUntil: ath.validUntil || ath.clearanceValidUntil || ''
          });
          updateAthleteAvailability(rec.coachId, ath.id, {
            status: 'Uncleared to play',
            expectedReturn: suspendedUntil,
            note: `Approved by Admin and Sports Director — Suspended for ${days} day(s) until ${suspendedUntil}: ` + rec.reason
          });
          pushStudentMailboxNotice(
            ath.id,
            `Disciplinary Notice: Suspended for ${days} Day(s)`,
            `Approved by Admin and Sports Director: You are suspended for ${days} day(s) (${rec.reason}). You will automatically be cleared to play again on ${suspendedUntil} — no clearance request is needed.`,
            'declined',
            'Admin & Sports Director'
          );
        } else if (rec.requestedAction === 'injured_reserve') {
          window.VH.records.athletes.update(ath.id, {
            status: 'Injured',
            injuredUntil: rec.expectedReturn || ''
          });
          updateAthleteAvailability(rec.coachId, ath.id, {
            status: 'Injured',
            injuryArea: rec.injuryArea || 'Medical Hold',
            expectedReturn: rec.expectedReturn || '',
            note: 'Approved by Admin and Sports Director — Injured Reserve: ' + rec.reason
          });
          pushStudentMailboxNotice(
            ath.id,
            'Injury Hold Notice — Temporarily Uncleared to Play',
            'Approved by Admin and Sports Director: Your injury report has been recorded (' + rec.reason + '). You are temporarily uncleared to play until cleared.',
            'declined',
            'Admin & Sports Director'
          );
        } else {
          window.VH.records.athletes.update(ath.id, { clearanceState: 'Temporarily Uncleared' });
          updateAthleteAvailability(rec.coachId, ath.id, {
            status: 'Uncleared to play',
            note: 'Approved by Admin and Sports Director — Temporarily Uncleared: ' + rec.reason
          });
          pushStudentMailboxNotice(
            ath.id,
            'Eligibility Notice — Temporarily Uncleared to Play',
            'Approved by Admin and Sports Director: You are temporarily uncleared to play (' + rec.reason + '). Coordinate with your coach and Athletic Admin.',
            'declined',
            'Admin & Sports Director'
          );
        }
      }
    } else {
      rec.adminResponse = commentClean || 'Coach report reviewed and declined by Athletic Administration.';
    }

    safeWrite(KEYS.COACH_REPORTS, reports);
    window.VH.rbac.logAudit('review_athlete_report', 'coach_reports', rec.id, { status: 'pending' }, {
      decision: decision,
      athleteId: rec.athleteId,
      requestedAction: rec.requestedAction
    });
    return { ok: true, report: rec };
  }

  window.VH.coachOps = {
    KEYS: KEYS,
    addDaysIso: addDaysIso,
    resolveExpiredSuspension: resolveExpiredSuspension,
    resolveAthleteDivision: resolveAthleteDivision,
    divisionMatches: divisionMatches,
    formatManilaDateTime: formatManilaDateTime,
    getAssignedAthletes: getAssignedAthletes,
    buildScheduleRosterBreakdown: buildScheduleRosterBreakdown,
    saveScheduleDraft: saveScheduleDraft,
    submitScheduleForApproval: submitScheduleForApproval,
    publishSchedule: publishSchedule,
    editPublishedSchedule: editPublishedSchedule,
    cancelSchedule: cancelSchedule,
    getCoachSchedules: getCoachSchedules,
    getScheduleDeliveryStats: getScheduleDeliveryStats,
    resendFailedDeliveries: resendFailedDeliveries,
    getAthleteSchedules: getAthleteSchedules,
    markDeliveryRead: markDeliveryRead,
    getTeamAvailabilityBoard: getTeamAvailabilityBoard,
    syncClearanceToAvailability: syncClearanceToAvailability,
    updateAthleteAvailability: updateAthleteAvailability,
    recordAttendance: recordAttendance,
    getAvailabilityHistory: getAvailabilityHistory,
    getAdminTeamAvailabilityCounts: getAdminTeamAvailabilityCounts,
    sendCoachMessage: sendCoachMessage,
    broadcastToAssignedTeam: broadcastToAssignedTeam,
    getMessagesForCoach: getMessagesForCoach,
    getMessagesForAthlete: getMessagesForAthlete,
    sendAnnouncement: sendAnnouncement,
    getAnnouncementsForCoach: getAnnouncementsForCoach,
    acknowledgeAnnouncement: acknowledgeAnnouncement,
    getAdminAnnouncements: getAdminAnnouncements,
    submitAthleteReport: submitAthleteReport,
    getAdminCoachReports: getAdminCoachReports,
    getCoachReportsForCoach: getCoachReportsForCoach,
    getUnreadAdminReportCount: getUnreadAdminReportCount,
    getUnreadCoachReportCount: getUnreadCoachReportCount,
    markAdminCoachReportRead: markAdminCoachReportRead,
    markCoachReportRead: markCoachReportRead,
    reviewCoachReport: reviewCoachReport
  };

})(window);
