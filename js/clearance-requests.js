/**
 * VarsityHub - Clearance Approval Requests & Mailbox Service (clearance-requests.js)
 * Additive localStorage-backed workflow between Athlete Portal and Admin Portal.
 * Keys:
 *  - vh.v1.clearance_requests
 *  - vh.v1.mailbox_messages
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  const REQUESTS_KEY = 'vh.v1.clearance_requests';
  const MAILBOX_KEY = 'vh.v1.mailbox_messages';
  const CLEARANCE_VALIDITY_DAYS = 365;
  const MAX_ATTACHMENT_BYTES = 500 * 1024; // 500 KB safety cap for localStorage

  const DEFAULT_MESSAGES = {
    approved: 'Your application is now approved, you are now cleared to play',
    declined: 'Your application has been declined please coordinate with athletic staffs'
  };

  function safeReadArray(key) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function safeWriteAll(requests, messages) {
    const reqJson = JSON.stringify(requests);
    const msgJson = JSON.stringify(messages);
    try {
      const prevReq = window.localStorage.getItem(REQUESTS_KEY);
      try {
        window.localStorage.setItem(REQUESTS_KEY, reqJson);
        window.localStorage.setItem(MAILBOX_KEY, msgJson);
        return { ok: true };
      } catch (innerErr) {
        if (prevReq !== null) {
          try { window.localStorage.setItem(REQUESTS_KEY, prevReq); } catch (e2) {}
        } else {
          try { window.localStorage.removeItem(REQUESTS_KEY); } catch (e2) {}
        }
        throw innerErr;
      }
    } catch (err) {
      const isQuota = err && (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014);
      return {
        ok: false,
        error: isQuota
          ? 'Browser storage is full. Please upload a smaller image or clear old files and try again.'
          : 'Unable to save request to browser storage.'
      };
    }
  }

  function addDaysISO(dateInput, days) {
    const d = dateInput ? new Date(dateInput) : new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }

  function todayISO() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.toISOString().split('T')[0];
  }

  function makeId(prefix) {
    if (window.VH.utils && typeof window.VH.utils.generateId === 'function') {
      return window.VH.utils.generateId(prefix);
    }
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function isClearanceValid(athlete, todayInput) {
    if (!athlete || typeof athlete !== 'object') return false;
    const today = todayInput ? new Date(todayInput) : new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = (todayInput && typeof todayInput === 'string' && /^\d{4}-\d{2}-\d{2}/.test(todayInput.trim()))
      ? todayInput.trim().slice(0, 10)
      : (today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0'));

    if (String(athlete.status || '').trim() === 'Suspended' && athlete.suspendedUntil && todayStr >= String(athlete.suspendedUntil).slice(0, 10)) {
      return true;
    }

    const state = String(athlete.clearanceState || athlete.medicalClearanceStatus || '').trim();
    if (state !== 'Cleared') return false;
    if (String(athlete.status || '').trim() !== 'Active') return false;
    const expiryStr = athlete.clearanceValidUntil || athlete.validUntil || athlete.clearanceExpires;
    if (!expiryStr) return false;

    const expiry = new Date(expiryStr);
    expiry.setHours(0, 0, 0, 0);
    if (isNaN(expiry.getTime())) return false;
    return expiry.getTime() >= today.getTime();
  }

  function getActiveRequest(athleteId) {
    if (!athleteId) return null;
    const requests = safeReadArray(REQUESTS_KEY);
    return requests.find(r => r.athleteId === athleteId && r.status === 'pending') || null;
  }

  function getRequestsForAthlete(athleteId) {
    if (!athleteId) return [];
    return safeReadArray(REQUESTS_KEY)
      .filter(r => r.athleteId === athleteId)
      .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  }

  function getLatestRequest(athleteId) {
    const list = getRequestsForAthlete(athleteId);
    return list.length > 0 ? list[0] : null;
  }

  function submitRequest(athleteId, attachment, options) {
    if (!athleteId || !window.VH.records || !window.VH.records.athletes) {
      return { ok: false, error: 'Athlete record not found.' };
    }
    const athlete = window.VH.records.athletes.get(athleteId);
    if (!athlete) {
      return { ok: false, error: 'Athlete profile no longer exists.' };
    }
    if (String(athlete.status || '').trim() === 'Suspended') {
      const suspEnd = athlete.suspendedUntil ? String(athlete.suspendedUntil).slice(0, 10) : '';
      if (!suspEnd || todayISO() < suspEnd) {
        return {
          ok: false,
          error: 'Suspended athletes do not submit clearance requests. You will automatically be cleared to play again on ' + (suspEnd || 'completion') + '.'
        };
      }
    }
    if (getActiveRequest(athleteId)) {
      return { ok: false, error: 'You already have a pending clearance request awaiting admin review.' };
    }
    if (!attachment || !attachment.dataUrl || !attachment.name) {
      return { ok: false, error: 'Please attach your signed medical clearance photo or PDF first.' };
    }
    if (attachment.size && attachment.size > MAX_ATTACHMENT_BYTES) {
      return { ok: false, error: 'Attachment exceeds the 500 KB limit. Please choose a smaller file.' };
    }

    const opts = options && typeof options === 'object' ? options : {};
    const clearanceType = opts.clearanceType === 'returning_player' ? 'returning_player' : 'new_player';
    const clearanceTypeLabel = clearanceType === 'returning_player' ? 'Returning Player' : 'New Player';

    const nowIso = new Date().toISOString();
    const athleteName = (athlete.firstName || '') + ' ' + (athlete.lastName || '');
    const req = {
      id: makeId('creq'),
      athleteId: athlete.id,
      athleteName: athleteName.trim() || 'Student-Athlete',
      categoryId: athlete.categoryId || '',
      clearanceType: clearanceType,
      clearanceTypeLabel: clearanceTypeLabel,
      status: 'pending',
      attachment: {
        name: String(attachment.name),
        type: String(attachment.type || 'application/octet-stream'),
        size: Number(attachment.size) || 0,
        dataUrl: String(attachment.dataUrl)
      },
      submittedAt: nowIso,
      openedAt: null,
      reviewedAt: null,
      reviewedBy: null,
      decision: null,
      responseMessage: '',
      responseSentAt: null,
      validFrom: null,
      validUntil: null
    };

    const msg = {
      id: makeId('cmsg'),
      requestId: req.id,
      to: 'admin',
      from: req.athleteName,
      subject: `Medical Clearance Request (${clearanceTypeLabel}) — ${req.athleteName}`,
      body: `Submitted ${clearanceTypeLabel} medical clearance documentation (${req.attachment.name}) for administrative verification.`,
      createdAt: nowIso,
      read: false
    };

    const requests = safeReadArray(REQUESTS_KEY);
    const messages = safeReadArray(MAILBOX_KEY);
    requests.unshift(req);
    messages.unshift(msg);

    const writeRes = safeWriteAll(requests, messages);
    if (!writeRes.ok) return writeRes;

    // Update existing athlete clearance field to Pending
    window.VH.records.athletes.update(athlete.id, {
      clearanceState: 'Pending'
    });

    return { ok: true, request: req, message: msg };
  }

  function getAdminInbox() {
    const requests = safeReadArray(REQUESTS_KEY);
    const messages = safeReadArray(MAILBOX_KEY);
    return requests
      .map(req => {
        const msg = messages.find(m => m.requestId === req.id && m.to === 'admin');
        return Object.assign({}, req, {
          unread: msg ? !msg.read : !req.openedAt,
          adminMessageId: msg ? msg.id : null
        });
      })
      .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  }

  function getRequestById(id) {
    return safeReadArray(REQUESTS_KEY).find(r => r.id === id) || null;
  }

  function openRequest(id) {
    const requests = safeReadArray(REQUESTS_KEY);
    const messages = safeReadArray(MAILBOX_KEY);
    const idx = requests.findIndex(r => r.id === id);
    if (idx === -1) return null;

    const nowIso = new Date().toISOString();
    if (!requests[idx].openedAt) {
      requests[idx].openedAt = nowIso;
    }
    messages.forEach(m => {
      if (m.requestId === id && m.to === 'admin') {
        m.read = true;
      }
    });
    safeWriteAll(requests, messages);
    return requests[idx];
  }

  function decideRequest(id, decision) {
    if (decision !== 'approved' && decision !== 'declined') {
      return { ok: false, error: 'Invalid decision.' };
    }
    const requests = safeReadArray(REQUESTS_KEY);
    const messages = safeReadArray(MAILBOX_KEY);
    const idx = requests.findIndex(r => r.id === id);
    if (idx === -1) return { ok: false, error: 'Request not found.' };
    if (requests[idx].responseSentAt) {
      return { ok: false, error: 'This request has already been finalized.' };
    }

    const athlete = window.VH.records && window.VH.records.athletes
      ? window.VH.records.athletes.get(requests[idx].athleteId)
      : null;
    if (decision === 'approved' && !athlete) {
      return { ok: false, error: 'Cannot approve: athlete record no longer exists.' };
    }

    const user = window.VH.auth && typeof window.VH.auth.getUser === 'function'
      ? window.VH.auth.getUser()
      : null;

    requests[idx].decision = decision;
    requests[idx].reviewedAt = new Date().toISOString();
    requests[idx].reviewedBy = (user && user.fullName) ? user.fullName : 'Admin Staff';
    if (!requests[idx].responseMessage ||
        requests[idx].responseMessage === DEFAULT_MESSAGES.approved ||
        requests[idx].responseMessage === DEFAULT_MESSAGES.declined) {
      requests[idx].responseMessage = DEFAULT_MESSAGES[decision];
    }

    const writeRes = safeWriteAll(requests, messages);
    if (!writeRes.ok) return writeRes;
    return { ok: true, request: requests[idx] };
  }

  function sendResponse(id, customMessage) {
    const requests = safeReadArray(REQUESTS_KEY);
    const messages = safeReadArray(MAILBOX_KEY);
    const idx = requests.findIndex(r => r.id === id);
    if (idx === -1) return { ok: false, error: 'Request not found.' };

    const req = requests[idx];
    if (req.responseSentAt) {
      return { ok: false, error: 'Response has already been sent for this request.' };
    }
    if (req.decision !== 'approved' && req.decision !== 'declined') {
      return { ok: false, error: 'Please select Approve or Decline before sending a response.' };
    }

    const athlete = window.VH.records && window.VH.records.athletes
      ? window.VH.records.athletes.get(req.athleteId)
      : null;
    if (req.decision === 'approved' && !athlete) {
      return { ok: false, error: 'Cannot approve: athlete record was deleted.' };
    }

    const bodyText = String(customMessage || req.responseMessage || DEFAULT_MESSAGES[req.decision]).trim()
      || DEFAULT_MESSAGES[req.decision];
    const nowIso = new Date().toISOString();
    const today = todayISO();
    const validUntil = req.decision === 'approved' ? addDaysISO(today, CLEARANCE_VALIDITY_DAYS) : null;

    req.status = req.decision;
    req.responseMessage = bodyText;
    req.responseSentAt = nowIso;
    req.validFrom = req.decision === 'approved' ? today : null;
    req.validUntil = validUntil;

    const athleteMsg = {
      id: makeId('cmsg'),
      requestId: req.id,
      to: req.athleteId,
      from: req.reviewedBy || 'Athletic Administration',
      subject: req.decision === 'approved'
        ? 'Medical Clearance Approved'
        : 'Medical Clearance Declined',
      body: bodyText,
      decision: req.decision,
      validFrom: req.validFrom,
      validUntil: req.validUntil,
      createdAt: nowIso,
      read: false
    };

    messages.unshift(athleteMsg);
    const writeRes = safeWriteAll(requests, messages);
    if (!writeRes.ok) return writeRes;

    // Sync into existing athlete record clearance fields + Coach availability board
    if (athlete) {
      if (req.decision === 'approved') {
        const updatedAth = window.VH.records.athletes.update(athlete.id, {
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: validUntil,
          clearanceValidUntil: validUntil,
          clearedAt: today,
          clearedTimestamp: nowIso
        });
        if (window.VH.coachOps && typeof window.VH.coachOps.syncClearanceToAvailability === 'function') {
          window.VH.coachOps.syncClearanceToAvailability(updatedAth || athlete.id, req.reviewedBy || 'Admin Clearance Approval');
        } else {
          try {
            const availKey = (window.VH.CONFIG && window.VH.CONFIG.STORAGE_KEYS && window.VH.CONFIG.STORAGE_KEYS.AVAILABILITY) || 'vh.v1.athlete_availability';
            const availMap = window.VH.storage ? (window.VH.storage.get(availKey) || {}) : JSON.parse(window.localStorage.getItem(availKey) || '{}');
            const prev = availMap[athlete.id] || {};
            availMap[athlete.id] = Object.assign({}, prev, {
              status: 'Cleared to play',
              injuryArea: '',
              injuryType: '',
              expectedReturn: '',
              returnToPlayStage: 'cleared',
              eligibilityDocsComplete: true,
              updatedByName: req.reviewedBy || 'Admin Clearance Approval',
              updatedAt: nowIso
            });
            if (window.VH.storage) window.VH.storage.set(availKey, availMap);
            else window.localStorage.setItem(availKey, JSON.stringify(availMap));
          } catch (_) {}
        }
      } else {
        const updatedAth = window.VH.records.athletes.update(athlete.id, {
          clearanceState: 'Rejected'
        });
        if (window.VH.coachOps && typeof window.VH.coachOps.syncClearanceToAvailability === 'function') {
          window.VH.coachOps.syncClearanceToAvailability(updatedAth || athlete.id, req.reviewedBy || 'Admin Clearance Review');
        }
      }
    }

    return { ok: true, request: req, message: athleteMsg };
  }

  function getAthleteInbox(athleteId) {
    if (!athleteId) return [];
    return safeReadArray(MAILBOX_KEY)
      .filter(m => m.to === athleteId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function markRead(messageId) {
    const requests = safeReadArray(REQUESTS_KEY);
    const messages = safeReadArray(MAILBOX_KEY);
    const msg = messages.find(m => m.id === messageId);
    if (!msg) return false;
    msg.read = true;
    safeWriteAll(requests, messages);
    return true;
  }

  function getUnreadCount(target) {
    if (!target) return 0;
    return safeReadArray(MAILBOX_KEY).filter(m => m.to === target && !m.read).length;
  }

  function markAllRead(target) {
    if (!target) return false;
    const requests = safeReadArray(REQUESTS_KEY);
    const messages = safeReadArray(MAILBOX_KEY);
    let changed = false;
    messages.forEach(m => {
      if (m.to === target && !m.read) {
        m.read = true;
        changed = true;
      }
    });
    if (!changed) return true;
    return safeWriteAll(requests, messages).ok;
  }

  function clearMailbox(target) {
    if (!target) return { ok: false, error: 'Missing mailbox target.' };
    const requests = safeReadArray(REQUESTS_KEY);
    const messages = safeReadArray(MAILBOX_KEY);
    if (target === 'admin') {
      const remainingRequests = requests.filter(r => r.status === 'pending');
      const remainingMessages = messages.filter(m => m.to !== 'admin');
      const res = safeWriteAll(remainingRequests, remainingMessages);
      if (!res.ok) return res;
      return { ok: true, pendingKept: remainingRequests.length };
    }
    const remainingMessages = messages.filter(m => m.to !== target);
    return safeWriteAll(requests, remainingMessages);
  }

  function bindStorageSync(callback) {
    if (typeof window.addEventListener !== 'function' || typeof callback !== 'function') return;
    window.addEventListener('storage', (e) => {
      if (!e || !e.key || e.key === REQUESTS_KEY || e.key === MAILBOX_KEY || e.key === 'vh.v1.athletes') {
        callback();
      }
    });
  }

  window.VH.clearanceRequests = {
    REQUESTS_KEY: REQUESTS_KEY,
    MAILBOX_KEY: MAILBOX_KEY,
    CLEARANCE_VALIDITY_DAYS: CLEARANCE_VALIDITY_DAYS,
    MAX_ATTACHMENT_BYTES: MAX_ATTACHMENT_BYTES,
    DEFAULT_MESSAGES: DEFAULT_MESSAGES,
    isClearanceValid: isClearanceValid,
    getActiveRequest: getActiveRequest,
    getRequestsForAthlete: getRequestsForAthlete,
    getLatestRequest: getLatestRequest,
    getRequestById: getRequestById,
    submitRequest: submitRequest,
    getAdminInbox: getAdminInbox,
    openRequest: openRequest,
    decideRequest: decideRequest,
    sendResponse: sendResponse,
    getAthleteInbox: getAthleteInbox,
    markRead: markRead,
    markAllRead: markAllRead,
    clearMailbox: clearMailbox,
    getUnreadCount: getUnreadCount,
    bindStorageSync: bindStorageSync
  };

})(window);
