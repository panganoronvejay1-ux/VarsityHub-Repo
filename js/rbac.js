/**
 * VarsityHub - Role-Based Access Control, Personal Accounts, Coach Assignments & Audit Log (rbac.js)
 * Retires the legacy shared coach login and enforces per-user identity & team scoping.
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  const KEYS = {
    USERS: 'vh.v1.users',
    ASSIGNMENTS: 'vh.v1.coach_assignments',
    INVITES: 'vh.v1.coach_invites',
    AUDIT_LOG: 'vh.v1.audit_log',
    LOCKOUT: 'vh.v1.auth_lockouts',
    LEGACY_MIGRATED: 'vh.v1.rbac_legacy_migrated'
  };

  const MAX_FAILED_ATTEMPTS = 5;
  const LOCKOUT_MS = 15 * 60 * 1000;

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

  function logAudit(action, entity, entityId, before, after, explicitActor) {
    const actor = explicitActor || (window.VH.auth && typeof window.VH.auth.getUser === 'function' ? window.VH.auth.getUser() : null);
    const logs = safeRead(KEYS.AUDIT_LOG, []);
    const entry = {
      id: makeId('aud'),
      actorId: actor ? (actor.userId || actor.username || 'system') : 'system',
      actorName: actor ? (actor.fullName || actor.name || 'System') : 'System',
      actorRole: actor ? (actor.role || 'system') : 'system',
      action: String(action || ''),
      entity: String(entity || ''),
      entityId: String(entityId || ''),
      before: before !== undefined ? before : null,
      after: after !== undefined ? after : null,
      at: new Date().toISOString()
    };
    logs.unshift(entry);
    if (logs.length > 500) logs.length = 500;
    safeWrite(KEYS.AUDIT_LOG, logs);
    return entry;
  }

  function normalizeDivision(div) {
    const raw = String(div || '').trim();
    if (!raw) return 'All';
    const low = raw.toLowerCase();
    if (low === 'all' || low === 'varsity') return 'All';
    const hasM = /\bmen'?s?\b/i.test(low) || low === 'male';
    const hasW = /\bwomen'?s?\b/i.test(low) || low === 'female';
    if (hasM && !hasW) return "Men's";
    if (hasW && !hasM) return "Women's";
    if (low.includes('co-ed') || low.includes('coed') || (hasM && hasW)) return 'Co-Ed';
    return raw;
  }

  function ensureSeededUsers() {
    let users = safeRead(KEYS.USERS, []);
    let assignments = safeRead(KEYS.ASSIGNMENTS, []);
    const migrated = safeRead(KEYS.LEGACY_MIGRATED, false);

    if (users.length === 0) {
      users = [
        {
          id: 'usr_admin_01',
          username: 'admin',
          email: 'a.vance@apex.edu',
          name: 'Dean Arthur Vance',
          role: 'admin',
          coachRank: null,
          status: 'active',
          mfaEnabled: true,
          passwordHash: 'apex2026',
          createdAt: new Date().toISOString()
        }
      ];
    }

    // Migrate seeded coaches to personal accounts & division-scoped assignments
    if (!migrated && window.VH.records && window.VH.records.coaches) {
      const coaches = window.VH.records.coaches.list();
      const categories = window.VH.records.categories ? window.VH.records.categories.list() : [];
      coaches.forEach((c, idx) => {
        const existingUser = users.find(u => u.coachRecordId === c.id || (c.email && u.email.toLowerCase() === c.email.toLowerCase()));
        const lastName = String(c.name || ('coach' + (idx + 1))).trim().split(/\s+/).pop().toLowerCase().replace(/[^a-z0-9]/g, '');
        const userId = existingUser ? existingUser.id : ('usr_' + c.id);
        if (!existingUser) {
          users.push({
            id: userId,
            coachRecordId: c.id,
            username: lastName || ('coach' + (idx + 1)),
            email: c.email || (lastName + '@apex.edu'),
            name: c.name || ('Coach ' + (idx + 1)),
            role: 'coach',
            coachRank: 'head',
            status: c.active === false ? 'inactive' : 'active',
            mfaEnabled: false,
            passwordHash: (lastName || 'coach') + '2026',
            legacyMigrated: true,
            createdAt: new Date().toISOString()
          });
        }
        if (c.categoryId && !assignments.some(a => a.coachId === userId && a.categoryId === c.categoryId)) {
          const cat = categories.find(ct => ct.id === c.categoryId);
          const rawDiv = c.division || c.genderDivision || (cat && (cat.genderDivision || cat.gender)) || 'All';
          assignments.push({
            id: makeId('asgn'),
            coachId: userId,
            sportId: c.categoryId,
            categoryId: c.categoryId,
            divisionId: normalizeDivision(rawDiv),
            activeFrom: new Date().toISOString().split('T')[0],
            activeTo: null
          });
        }
      });

      safeWrite(KEYS.USERS, users);
      safeWrite(KEYS.ASSIGNMENTS, assignments);
      safeWrite(KEYS.LEGACY_MIGRATED, true);
      logAudit('legacy_cutover', 'auth', 'shared_coach_login', { sharedUsername: 'coach' }, { retired: true, migratedCoaches: coaches.length }, { userId: 'system', fullName: 'System Cutover', role: 'system' });
    } else {
      if (users.length > 0 && !safeRead(KEYS.USERS, null)) {
        safeWrite(KEYS.USERS, users);
      }
      // Sync division scope onto already-migrated seeded coaches if an existing assignment lacks narrow division
      if (window.VH.records && window.VH.records.coaches && assignments.length > 0) {
        const defaultDivById = {
          coach_bb_01: "Men's",
          coach_vb_01: "Women's",
          coach_soc_01: "Men's",
          coach_swm_01: "Women's",
          coach_trk_01: "Men's",
          coach_ten_01: "Women's"
        };
        const coaches = window.VH.records.coaches.list();
        let changed = false;
        assignments.forEach(a => {
          const u = users.find(usr => usr.id === a.coachId);
          const c = u ? coaches.find(ch => ch.id === u.coachRecordId || (ch.email && ch.email.toLowerCase() === String(u.email || '').toLowerCase())) : null;
          const targetDiv = (c && (c.division || c.genderDivision)) || (c && defaultDivById[c.id]) || null;
          if (targetDiv && (a.divisionId === 'All' || a.divisionId === "Men's & Women's" || String(a.divisionId || '').toLowerCase().includes('co-ed'))) {
            a.divisionId = normalizeDivision(targetDiv);
            changed = true;
          }
          if (c && !c.division && targetDiv && typeof window.VH.records.coaches.update === 'function') {
            window.VH.records.coaches.update(c.id, { division: normalizeDivision(targetDiv) });
          }
        });
        if (changed) safeWrite(KEYS.ASSIGNMENTS, assignments);
      }
    }
  }

  function pruneDeletedCoachUsers() {
    if (!window.VH.records || !window.VH.records.coaches || typeof window.VH.records.coaches.list !== 'function') {
      return;
    }
    const users = safeRead(KEYS.USERS, []);
    if (users.length === 0) return;
    const dirCoaches = window.VH.records.coaches.list();
    const removedIds = new Set();

    const keptUsers = users.filter(u => {
      if (u.role !== 'coach') return true;
      if (!u.legacyMigrated && !u.coachRecordId) return true;
      const existsInDir = dirCoaches.some(c =>
        (u.coachRecordId && c.id === u.coachRecordId) ||
        (c.email && u.email && u.email.toLowerCase() === c.email.toLowerCase())
      );
      if (!existsInDir) {
        removedIds.add(u.id);
        return false;
      }
      return true;
    });

    if (removedIds.size > 0) {
      safeWrite(KEYS.USERS, keptUsers);
      const assignments = safeRead(KEYS.ASSIGNMENTS, []);
      safeWrite(KEYS.ASSIGNMENTS, assignments.filter(a => !removedIds.has(a.coachId)));
    }
  }

  function syncDirectoryCoaches() {
    if (!window.VH.records || !window.VH.records.coaches || typeof window.VH.records.coaches.list !== 'function') {
      return;
    }
    const dirCoaches = window.VH.records.coaches.list();
    if (dirCoaches.length === 0) return;

    const users = safeRead(KEYS.USERS, []);
    const assignments = safeRead(KEYS.ASSIGNMENTS, []);
    const categories = window.VH.records.categories ? window.VH.records.categories.list() : [];
    let usersChanged = false;
    let asgChanged = false;

    dirCoaches.forEach((c, idx) => {
      if (c.active === false) return;
      const cEmail = String(c.email || '').trim().toLowerCase();
      let existingUser = users.find(u =>
        u.role === 'coach' && (
          u.coachRecordId === c.id ||
          (cEmail && u.email && u.email.toLowerCase() === cEmail)
        )
      );

      if (!existingUser && cEmail) {
        const lastName = String(c.name || ('coach' + (idx + 1))).trim().split(/\s+/).pop().toLowerCase().replace(/[^a-z0-9]/g, '');
        const baseHandle = (c.username && String(c.username).trim().toLowerCase()) || cEmail.split('@')[0].replace(/[^a-z0-9._-]/g, '') || lastName || ('coach' + (idx + 1));
        existingUser = {
          id: 'usr_' + c.id,
          coachRecordId: c.id,
          username: baseHandle,
          email: cEmail,
          name: c.name || ('Coach ' + (idx + 1)),
          role: 'coach',
          coachRank: c.coachRank === 'assistant' ? 'assistant' : 'head',
          status: 'active',
          emailVerified: true,
          mfaEnabled: false,
          passwordHash: c.portalPassword || 'coach2026',
          createdAt: new Date().toISOString()
        };
        users.push(existingUser);
        usersChanged = true;
      } else if (existingUser && !existingUser.coachRecordId) {
        existingUser.coachRecordId = c.id;
        usersChanged = true;
      }

      if (existingUser && c.categoryId && !assignments.some(a => a.coachId === existingUser.id && a.categoryId === c.categoryId)) {
        const cat = categories.find(ct => ct.id === c.categoryId);
        const rawDiv = c.division || c.genderDivision || (cat && (cat.genderDivision || cat.gender)) || 'All';
        assignments.push({
          id: makeId('asgn'),
          coachId: existingUser.id,
          sportId: c.categoryId,
          categoryId: c.categoryId,
          divisionId: normalizeDivision(rawDiv),
          activeFrom: new Date().toISOString().split('T')[0],
          activeTo: null
        });
        asgChanged = true;
      }
    });

    if (usersChanged) safeWrite(KEYS.USERS, users);
    if (asgChanged) safeWrite(KEYS.ASSIGNMENTS, assignments);
  }

  function getUsers(filterFn) {
    ensureSeededUsers();
    pruneDeletedCoachUsers();
    syncDirectoryCoaches();
    const list = safeRead(KEYS.USERS, []);
    return typeof filterFn === 'function' ? list.filter(filterFn) : list;
  }

  function getQuickDemoCoaches() {
    const activeCoaches = getUsers(u => u.role === 'coach' && u.status === 'active');
    const dirCoaches = (window.VH.records && window.VH.records.coaches && typeof window.VH.records.coaches.list === 'function')
      ? window.VH.records.coaches.list()
      : null;

    return activeCoaches.filter(u => {
      const asg = getCoachAssignments(u.id);
      if (!asg || asg.length === 0) return false;
      if (dirCoaches) {
        const matchedDir = dirCoaches.find(c =>
          (u.coachRecordId && c.id === u.coachRecordId) ||
          (c.email && u.email && u.email.toLowerCase() === c.email.toLowerCase())
        );
        if ((u.legacyMigrated || u.coachRecordId) && !matchedDir) return false;
        if (matchedDir && matchedDir.active === false) return false;
      }
      return true;
    });
  }

  function removeCoachAccount(coachIdOrRecordId, optionalEmail) {
    const actor = window.VH.auth ? window.VH.auth.getUser() : null;
    if (!actor || actor.role !== 'admin') {
      return { ok: false, error: 'Only Admin can remove coach accounts.' };
    }
    const targetId = String(coachIdOrRecordId || '').trim();
    const targetEmail = String(optionalEmail || '').trim().toLowerCase();
    const users = safeRead(KEYS.USERS, []);
    const removedUsers = [];
    const nextUsers = users.filter(u => {
      if (u.role !== 'coach') return true;
      const isMatch = (targetId && (u.id === targetId || u.coachRecordId === targetId)) ||
        (targetEmail && u.email && u.email.toLowerCase() === targetEmail);
      if (isMatch) {
        removedUsers.push(u);
        return false;
      }
      return true;
    });

    if (removedUsers.length > 0) {
      const removedIds = new Set(removedUsers.map(u => u.id));
      safeWrite(KEYS.USERS, nextUsers);
      const assignments = safeRead(KEYS.ASSIGNMENTS, []);
      safeWrite(KEYS.ASSIGNMENTS, assignments.filter(a => !removedIds.has(a.coachId)));
      removedUsers.forEach(u => {
        logAudit('delete_coach_account', 'users', u.id, { email: u.email, name: u.name }, { deleted: true });
      });
    }
    return { ok: true, removedCount: removedUsers.length };
  }

  function createCoachAccount(payload) {
    const actor = window.VH.auth ? window.VH.auth.getUser() : null;
    if (!actor || actor.role !== 'admin') {
      return { ok: false, error: 'Only Admin can create coach accounts.' };
    }
    const name = String(payload && payload.name || '').trim();
    const email = String(payload && payload.email || '').trim().toLowerCase();
    const password = String(payload && payload.password || '').trim();
    const coachRank = payload && payload.coachRank === 'assistant' ? 'assistant' : 'head';
    const categoryId = payload && (payload.categoryId || (Array.isArray(payload.categoryIds) ? payload.categoryIds[0] : '')) || '';
    const categories = window.VH.records && window.VH.records.categories ? window.VH.records.categories.list() : [];
    const cat = categories.find(c => c.id === categoryId);
    const divisionId = normalizeDivision(
      (payload && payload.divisionId) || (cat && (cat.genderDivision || cat.gender)) || "Men's"
    );

    if (!name || !email) {
      return { ok: false, error: 'Coach name and email are required.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Coach password must be at least 6 characters.' };
    }

    const users = getUsers();
    let coachRecordId = payload && payload.coachRecordId ? String(payload.coachRecordId) : '';
    const existingByEmail = users.find(u => u.email && u.email.toLowerCase() === email);
    if (existingByEmail) {
      if (coachRecordId && (existingByEmail.coachRecordId === coachRecordId || existingByEmail.id === ('usr_' + coachRecordId))) {
        existingByEmail.coachRecordId = coachRecordId;
        existingByEmail.name = name;
        existingByEmail.email = email;
        existingByEmail.coachRank = coachRank;
        existingByEmail.passwordHash = password;
        existingByEmail.status = 'active';
        safeWrite(KEYS.USERS, users);
        if (categoryId) {
          setCoachAssignments(existingByEmail.id, [{
            categoryId: categoryId,
            divisionId: divisionId
          }]);
        }
        logAudit('create_coach_account', 'users', existingByEmail.id, null, { email: email, name: name, categoryId: categoryId, divisionId: divisionId });
        return { ok: true, user: existingByEmail };
      }
      return { ok: false, error: 'An account with this email already exists.' };
    }

    if (!coachRecordId && window.VH.records && window.VH.records.coaches && categoryId) {
      const createdDir = window.VH.records.coaches.create({
        categoryId: categoryId,
        division: divisionId,
        coachRank: coachRank,
        name: name,
        title: (coachRank === 'assistant' ? 'Assistant Coach' : 'Head Coach'),
        email: email,
        office: 'Athletics Complex',
        experience: 3,
        experienceYears: 3,
        active: true
      });
      if (createdDir && createdDir.id) coachRecordId = createdDir.id;
    }

    const userId = makeId('usr');
    const baseUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '') || ('coach_' + userId);
    const username = users.some(u => u.username && u.username.toLowerCase() === baseUsername)
      ? (baseUsername + '_' + userId.slice(-4))
      : baseUsername;

    const newUser = {
      id: userId,
      coachRecordId: coachRecordId || ('coach_' + userId),
      username: username,
      email: email,
      name: name,
      role: 'coach',
      coachRank: coachRank,
      status: 'active',
      emailVerified: true,
      mfaEnabled: false,
      passwordHash: password,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    safeWrite(KEYS.USERS, users);

    if (categoryId) {
      const assignments = safeRead(KEYS.ASSIGNMENTS, []);
      assignments.push({
        id: makeId('asgn'),
        coachId: userId,
        sportId: categoryId,
        categoryId: categoryId,
        divisionId: divisionId,
        activeFrom: new Date().toISOString().split('T')[0],
        activeTo: null
      });
      safeWrite(KEYS.ASSIGNMENTS, assignments);
    }

    logAudit('create_coach_account', 'users', userId, null, { email: email, name: name, categoryId: categoryId, divisionId: divisionId });
    return { ok: true, user: newUser };
  }

  function updateCoachAccount(coachIdOrRecordId, updates) {
    const actor = window.VH.auth ? window.VH.auth.getUser() : null;
    if (!actor || actor.role !== 'admin') {
      return { ok: false, error: 'Only Admin can update coach accounts.' };
    }
    const targetId = String(coachIdOrRecordId || '').trim();
    const prevEmail = String(updates && updates.previousEmail || '').trim().toLowerCase();
    const nextEmail = String(updates && updates.email || '').trim().toLowerCase();
    const users = getUsers();
    const idx = users.findIndex(u =>
      u.role === 'coach' && (
        (targetId && (u.id === targetId || u.coachRecordId === targetId)) ||
        (prevEmail && u.email && u.email.toLowerCase() === prevEmail) ||
        (nextEmail && u.email && u.email.toLowerCase() === nextEmail)
      )
    );
    if (idx === -1) return { ok: false, error: 'Coach user not found.' };

    if (updates.name) users[idx].name = String(updates.name).trim();
    if (nextEmail) users[idx].email = nextEmail;
    if (updates.coachRank) users[idx].coachRank = updates.coachRank === 'assistant' ? 'assistant' : 'head';
    if (updates.password && String(updates.password).trim().length >= 6) {
      users[idx].passwordHash = String(updates.password).trim();
    }
    safeWrite(KEYS.USERS, users);

    if (updates.categoryId) {
      setCoachAssignments(users[idx].id, [{
        categoryId: updates.categoryId,
        divisionId: normalizeDivision(updates.divisionId || "Men's")
      }]);
    }
    logAudit('update_coach_account', 'users', users[idx].id, null, { email: users[idx].email, name: users[idx].name });
    return { ok: true, user: users[idx] };
  }

  function getUserById(id) {
    return getUsers().find(u => u.id === id) || null;
  }

  function getLockoutState(identifier) {
    const key = String(identifier || '').trim().toLowerCase();
    const map = safeRead(KEYS.LOCKOUT, {});
    const rec = map[key];
    if (!rec) return { locked: false, attempts: 0 };
    if (rec.lockedUntil && Date.now() < rec.lockedUntil) {
      return { locked: true, lockedUntil: rec.lockedUntil, attempts: rec.attempts };
    }
    return { locked: false, attempts: rec.attempts || 0 };
  }

  function recordAuthFailure(identifier) {
    const key = String(identifier || '').trim().toLowerCase();
    const map = safeRead(KEYS.LOCKOUT, {});
    const cur = map[key] || { attempts: 0, lockedUntil: null };
    cur.attempts += 1;
    if (cur.attempts >= MAX_FAILED_ATTEMPTS) {
      cur.lockedUntil = Date.now() + LOCKOUT_MS;
    }
    map[key] = cur;
    safeWrite(KEYS.LOCKOUT, map);
    return cur;
  }

  function clearAuthFailure(identifier) {
    const key = String(identifier || '').trim().toLowerCase();
    const map = safeRead(KEYS.LOCKOUT, {});
    if (map[key]) {
      delete map[key];
      safeWrite(KEYS.LOCKOUT, map);
    }
  }

  function authenticate(identifier, password) {
    ensureSeededUsers();
    const idClean = String(identifier || '').trim().toLowerCase();
    const pwClean = String(password || '').trim();

    if (!idClean || !pwClean) {
      return { success: false, error: 'Please enter both your email/username and password.' };
    }

    // Explicitly block retired shared coach login
    if (idClean === 'coach') {
      logAudit('login_blocked_legacy', 'auth', 'coach', null, { reason: 'shared_login_retired' }, { userId: 'anonymous', fullName: 'Anonymous', role: 'anonymous' });
      return { success: false, error: 'The shared coach login has been retired. Please sign in with your personal coach email or username.' };
    }

    const lock = getLockoutState(idClean);
    if (lock.locked) {
      return { success: false, error: 'Too many failed attempts. Account temporarily locked for 15 minutes.' };
    }

    const user = getUsers().find(u =>
      u.email.toLowerCase() === idClean || u.username.toLowerCase() === idClean
    );

    if (!user || user.passwordHash !== pwClean) {
      recordAuthFailure(idClean);
      logAudit('login_failed', 'auth', idClean, null, { reason: 'invalid_credentials' }, { userId: idClean, fullName: idClean, role: 'unknown' });
      return { success: false, error: 'Invalid credentials. Please check your email/username and password.' };
    }

    if (user.status !== 'active') {
      logAudit('login_blocked_inactive', 'auth', user.id, null, { status: user.status }, { userId: user.id, fullName: user.name, role: user.role });
      return { success: false, error: 'This account has been deactivated. Contact the Athletic Administrator.' };
    }

    if (user.role === 'coach' && (user.legacyMigrated || user.coachRecordId) && window.VH.records && window.VH.records.coaches) {
      const dirCoaches = window.VH.records.coaches.list();
      const matchedDir = dirCoaches.find(c =>
        (user.coachRecordId && c.id === user.coachRecordId) ||
        (c.email && user.email && user.email.toLowerCase() === c.email.toLowerCase())
      );
      if (!matchedDir || matchedDir.active === false) {
        logAudit('login_blocked_deleted', 'auth', user.id, null, { reason: 'coach_deleted_or_inactive' }, { userId: user.id, fullName: user.name, role: user.role });
        return { success: false, error: 'This coach account has been deleted or removed. Contact the Athletic Administrator.' };
      }
    }

    clearAuthFailure(idClean);
    logAudit('login_success', 'auth', user.id, null, { role: user.role }, { userId: user.id, fullName: user.name, role: user.role });
    return { success: true, user: user };
  }

  function getCoachAssignments(coachId) {
    ensureSeededUsers();
    if (!coachId) return [];
    const today = new Date().toISOString().split('T')[0];
    return safeRead(KEYS.ASSIGNMENTS, []).filter(a => {
      if (a.coachId !== coachId) return false;
      if (a.activeTo && a.activeTo < today) return false;
      return true;
    });
  }

  function setCoachAssignments(coachId, assignmentsList) {
    const actor = window.VH.auth ? window.VH.auth.getUser() : null;
    if (!actor || actor.role !== 'admin') {
      return { ok: false, error: 'Only Admin can modify coach assignments.' };
    }
    const all = safeRead(KEYS.ASSIGNMENTS, []);
    const before = all.filter(a => a.coachId === coachId);
    const others = all.filter(a => a.coachId !== coachId);
    const next = (assignmentsList || []).map(item => ({
      id: item.id || makeId('asgn'),
      coachId: coachId,
      sportId: item.sportId || item.categoryId,
      categoryId: item.categoryId,
      divisionId: item.divisionId || 'All',
      activeFrom: item.activeFrom || new Date().toISOString().split('T')[0],
      activeTo: item.activeTo || null
    }));
    safeWrite(KEYS.ASSIGNMENTS, others.concat(next));
    logAudit('update_assignments', 'coach_assignments', coachId, before, next);
    return { ok: true, assignments: next };
  }

  function canCoachAccessTeam(coachId, categoryId, divisionId) {
    const user = getUserById(coachId);
    if (!user || user.role !== 'coach' || user.status !== 'active') return false;
    const assignments = getCoachAssignments(coachId);
    const reqDiv = divisionId ? normalizeDivision(divisionId) : null;
    return assignments.some(a => {
      if (a.categoryId !== categoryId) return false;
      const asgDiv = normalizeDivision(a.divisionId || 'All');
      if (!reqDiv || reqDiv === 'All') return true;
      if (asgDiv === 'All' || asgDiv === 'Co-Ed') return true;
      return asgDiv.toLowerCase() === reqDiv.toLowerCase();
    });
  }

  function inviteCoach(payload) {
    const actor = window.VH.auth ? window.VH.auth.getUser() : null;
    if (!actor || actor.role !== 'admin') {
      return { ok: false, error: 'Only Admin can invite coaches.' };
    }
    const email = String(payload && payload.email || '').trim().toLowerCase();
    const name = String(payload && payload.name || '').trim();
    const coachRank = payload && payload.coachRank === 'assistant' ? 'assistant' : 'head';
    const categoryIds = Array.isArray(payload && payload.categoryIds) ? payload.categoryIds : [];
    const divisionId = payload && payload.divisionId ? normalizeDivision(payload.divisionId) : null;

    if (!email || !name) return { ok: false, error: 'Name and email are required.' };
    if (getUsers().some(u => u.email.toLowerCase() === email)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const invites = safeRead(KEYS.INVITES, []);
    const invite = {
      id: makeId('inv'),
      email: email,
      name: name,
      coachRank: coachRank,
      categoryIds: categoryIds,
      divisionId: divisionId,
      token: 'inv_' + Math.random().toString(36).slice(2, 10).toUpperCase(),
      status: 'pending',
      createdBy: actor.userId || actor.username,
      createdAt: new Date().toISOString()
    };
    invites.unshift(invite);
    safeWrite(KEYS.INVITES, invites);
    logAudit('invite_coach', 'coach_invites', invite.id, null, { email: email, name: name, coachRank: coachRank, categoryIds: categoryIds, divisionId: divisionId });
    return { ok: true, invite: invite };
  }

  function getInvites() {
    return safeRead(KEYS.INVITES, []);
  }

  function acceptInvite(token, password) {
    const t = String(token || '').trim();
    const pw = String(password || '').trim();
    if (!t || pw.length < 6) {
      return { ok: false, error: 'Valid invite token and password (min 6 characters) are required.' };
    }
    const invites = safeRead(KEYS.INVITES, []);
    const inv = invites.find(i => i.token === t && i.status === 'pending');
    if (!inv) return { ok: false, error: 'Invite token is invalid or already used.' };

    const username = inv.email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '');
    const userId = makeId('usr');
    const categories = window.VH.records && window.VH.records.categories ? window.VH.records.categories.list() : [];
    const firstCat = categories.find(c => c.id === inv.categoryIds[0]);
    const resolvedDiv = inv.divisionId
      ? normalizeDivision(inv.divisionId)
      : normalizeDivision((firstCat && (firstCat.genderDivision || firstCat.gender)) || 'All');

    const users = getUsers();
    const newUser = {
      id: userId,
      coachRecordId: 'coach_' + userId,
      username: username,
      email: inv.email,
      name: inv.name,
      role: 'coach',
      coachRank: inv.coachRank || 'head',
      status: 'active',
      emailVerified: true,
      mfaEnabled: false,
      passwordHash: pw,
      createdAt: new Date().toISOString()
    };
    users.push(newUser);
    safeWrite(KEYS.USERS, users);

    // Also add to VH.records.coaches directory if categoryIds provided
    if (window.VH.records && window.VH.records.coaches && inv.categoryIds.length > 0) {
      window.VH.records.coaches.create({
        id: 'coach_' + userId,
        categoryId: inv.categoryIds[0],
        division: resolvedDiv,
        name: inv.name,
        title: (inv.coachRank === 'assistant' ? 'Assistant Coach' : 'Head Coach') + (resolvedDiv !== 'All' ? ` (${resolvedDiv})` : ''),
        email: inv.email,
        active: true
      });
    }

    const assignments = safeRead(KEYS.ASSIGNMENTS, []);
    inv.categoryIds.forEach(catId => {
      const cat = categories.find(c => c.id === catId);
      const asgDiv = inv.divisionId
        ? normalizeDivision(inv.divisionId)
        : normalizeDivision((cat && (cat.genderDivision || cat.gender)) || 'All');
      assignments.push({
        id: makeId('asgn'),
        coachId: userId,
        sportId: catId,
        categoryId: catId,
        divisionId: asgDiv,
        activeFrom: new Date().toISOString().split('T')[0],
        activeTo: null
      });
    });
    safeWrite(KEYS.ASSIGNMENTS, assignments);

    inv.status = 'accepted';
    inv.acceptedAt = new Date().toISOString();
    safeWrite(KEYS.INVITES, invites);

    logAudit('accept_invite', 'users', userId, null, { email: inv.email, role: 'coach' }, { userId: userId, fullName: inv.name, role: 'coach' });
    return { ok: true, user: newUser };
  }

  function setCoachStatus(coachId, newStatus) {
    const actor = window.VH.auth ? window.VH.auth.getUser() : null;
    if (!actor || actor.role !== 'admin') {
      return { ok: false, error: 'Only Admin can activate or deactivate coaches.' };
    }
    const users = getUsers();
    const idx = users.findIndex(u => u.id === coachId && u.role === 'coach');
    if (idx === -1) return { ok: false, error: 'Coach account not found.' };
    const before = { status: users[idx].status };
    users[idx].status = newStatus === 'active' ? 'active' : 'inactive';
    safeWrite(KEYS.USERS, users);
    logAudit(newStatus === 'active' ? 'reactivate_coach' : 'deactivate_coach', 'users', coachId, before, { status: users[idx].status });
    return { ok: true, user: users[idx] };
  }

  function getAuditLog() {
    const actor = window.VH.auth ? window.VH.auth.getUser() : null;
    if (!actor || actor.role !== 'admin') {
      return [];
    }
    return safeRead(KEYS.AUDIT_LOG, []);
  }

  function requireRole(expectedRole, redirectUrl) {
    const sess = window.VH.auth ? window.VH.auth.getSession() : null;
    if (!sess) {
      if (window.location && redirectUrl) window.location.href = redirectUrl;
      return false;
    }
    const user = getUserById(sess.userId);
    if (user && user.status !== 'active') {
      if (window.VH.auth && typeof window.VH.auth.logout === 'function') {
        window.VH.auth.logout(redirectUrl);
      }
      return false;
    }
    if (sess.role !== expectedRole) {
      if (window.location && redirectUrl) window.location.href = redirectUrl;
      return false;
    }
    return true;
  }

  window.VH.rbac = {
    KEYS: KEYS,
    normalizeDivision: normalizeDivision,
    ensureSeededUsers: ensureSeededUsers,
    getUsers: getUsers,
    getQuickDemoCoaches: getQuickDemoCoaches,
    createCoachAccount: createCoachAccount,
    updateCoachAccount: updateCoachAccount,
    removeCoachAccount: removeCoachAccount,
    getUserById: getUserById,
    authenticate: authenticate,
    getCoachAssignments: getCoachAssignments,
    setCoachAssignments: setCoachAssignments,
    canCoachAccessTeam: canCoachAccessTeam,
    inviteCoach: inviteCoach,
    getInvites: getInvites,
    acceptInvite: acceptInvite,
    setCoachStatus: setCoachStatus,
    getAuditLog: getAuditLog,
    logAudit: logAudit,
    requireRole: requireRole
  };

})(window);
