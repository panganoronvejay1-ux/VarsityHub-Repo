/**
 * VarsityHub - Robust Demo Dataset Seeder (seed.js)
 * Populates 6 sports categories, 24+ athletes, coaches, schedules, and standings
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  window.VH.seed = {
    /**
     * Initializes demo data in localStorage if not already present, or if forced
     * @param {boolean} forceReset 
     */
    init: function(forceReset) {
      const isSeeded = window.VH.storage.get(window.VH.CONFIG.STORAGE_KEYS.SEEDED, false);
      if (isSeeded && !forceReset) {
        return false;
      }

      console.log('[VarsityHub] Seeding realistic demonstration data for 6 categories...');

      // 1. Categories
      const categories = window.VH.CONFIG.DEFAULT_CATEGORIES;
      window.VH.storage.set(window.VH.CONFIG.STORAGE_KEYS.CATEGORIES, categories);

      // 2. Coaches (separated by Sport + Division so Men's & Women's coaches are distinct)
      const coaches = [
        {
          id: 'coach_bb_01',
          categoryId: 'cat_basketball',
          division: "Men's",
          name: 'Marcus Vance',
          title: "Head Coach - Basketball (Men's)",
          email: 'm.vance@apex.edu',
          phone: '(555) 234-8901',
          experienceYears: 12,
          office: 'Athletics Center, Rm 204',
          active: true
        },
        {
          id: 'coach_vb_01',
          categoryId: 'cat_volleyball',
          division: "Women's",
          name: 'Elena Rostova',
          title: "Head Coach - Volleyball (Women's)",
          email: 'e.rostova@apex.edu',
          phone: '(555) 234-8902',
          experienceYears: 9,
          office: 'Court Pavilion, Rm 112',
          active: true
        },
        {
          id: 'coach_soc_01',
          categoryId: 'cat_soccer',
          division: "Men's",
          name: 'David Sterling',
          title: "Head Coach - Soccer (Men's)",
          email: 'd.sterling@apex.edu',
          phone: '(555) 234-8903',
          experienceYears: 14,
          office: 'Field House, Rm 105',
          active: true
        },
        {
          id: 'coach_swm_01',
          categoryId: 'cat_swimming',
          division: "Women's",
          name: 'Sarah Chen',
          title: "Aquatics Director & Swim Coach (Women's)",
          email: 's.chen@apex.edu',
          phone: '(555) 234-8904',
          experienceYears: 8,
          office: 'Natatorium Office 3',
          active: true
        },
        {
          id: 'coach_trk_01',
          categoryId: 'cat_track',
          division: "Men's",
          name: 'Arthur Pendelton',
          title: "Head Coach - Track & Field (Men's)",
          email: 'a.pendelton@apex.edu',
          phone: '(555) 234-8905',
          experienceYears: 16,
          office: 'Stadium East Wing, Rm 12',
          active: true
        },
        {
          id: 'coach_ten_01',
          categoryId: 'cat_tennis',
          division: "Women's",
          name: 'Claire Dupont',
          title: "Head Coach - Varsity Tennis (Women's)",
          email: 'c.dupont@apex.edu',
          phone: '(555) 234-8906',
          experienceYears: 11,
          office: 'Racquet Center, Rm 101',
          active: true
        }
      ];
      window.VH.storage.set(window.VH.CONFIG.STORAGE_KEYS.COACHES, coaches);

      // Helper for dates relative to today
      const today = new Date();
      function getOffsetDate(daysOffset) {
        const d = new Date(today);
        d.setDate(d.getDate() + daysOffset);
        return d.toISOString().split('T')[0];
      }

      // 3. Athletes (4 per category = 24 athletes total, covering all clearance statuses)
      const athletes = [
        // --- Basketball ---
        {
          id: 'ath_bb_01',
          categoryId: 'cat_basketball',
          gender: 'Male',
          firstName: 'Jordan',
          lastName: 'Hayes',
          jerseyNo: 3,
          position: 'Point Guard',
          yearLevel: 'Senior',
          dateOfBirth: '2004-03-15',
          heightCm: 188,
          weightKg: 84,
          photo: '',
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(180),
          stats: { ppg: 24.5, rpg: 5.2, apg: 7.8, fgPct: 48.6 },
          topStats: { ppg: 24.5, apg: 7.8 },
          isStar: true,
          bio: 'Team captain and all-conference starting playmaker.'
        },
        {
          id: 'ath_bb_02',
          categoryId: 'cat_basketball',
          gender: 'Male',
          firstName: 'Malik',
          lastName: 'Washington',
          jerseyNo: 15,
          position: 'Center',
          yearLevel: 'Junior',
          dateOfBirth: '2005-01-22',
          heightCm: 206,
          weightKg: 108,
          photo: '',
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(90),
          stats: { ppg: 16.8, rpg: 11.4, apg: 1.6, fgPct: 56.2 },
          topStats: { rpg: 11.4, ppg: 16.8 },
          isStar: false,
          bio: 'Defensive anchor leading the conference in blocked shots.'
        },
        {
          id: 'ath_bb_03',
          categoryId: 'cat_basketball',
          gender: 'Male',
          firstName: 'Zachary',
          lastName: 'Miller',
          jerseyNo: 21,
          position: 'Shooting Guard',
          yearLevel: 'Sophomore',
          dateOfBirth: '2005-11-04',
          heightCm: 193,
          weightKg: 88,
          status: 'Injured',
          injuredUntil: getOffsetDate(25),
          clearanceState: 'Pending',
          validUntil: getOffsetDate(120),
          stats: { ppg: 14.2, rpg: 3.1, apg: 2.4, fgPct: 41.5 },
          topStats: { ppg: 14.2 },
          isStar: false,
          bio: 'Recovering from Grade 1 ankle sprain. Expected back in 3 weeks.'
        },
        {
          id: 'ath_bb_04',
          categoryId: 'cat_basketball',
          gender: 'Male',
          firstName: 'Darius',
          lastName: 'Cole',
          jerseyNo: 33,
          position: 'Power Forward',
          yearLevel: 'Freshman',
          dateOfBirth: '2006-08-19',
          heightCm: 201,
          weightKg: 98,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(8), // renew soon!
          stats: { ppg: 9.4, rpg: 6.8, apg: 1.2, fgPct: 50.1 },
          topStats: { rpg: 6.8 },
          isStar: false,
          bio: 'Versatile forward with explosive transition capability.'
        },

        // --- Volleyball ---
        {
          id: 'ath_vb_01',
          categoryId: 'cat_volleyball',
          gender: 'Female',
          firstName: 'Maya',
          lastName: 'Lin',
          jerseyNo: 7,
          position: 'Outside Hitter',
          yearLevel: 'Junior',
          dateOfBirth: '2004-06-18',
          heightCm: 183,
          weightKg: 69,
          photo: '',
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(210),
          stats: { kills: 4.8, blocks: 0.9, aces: 34, digs: 3.2 },
          topStats: { kills: 4.8, aces: 34 },
          isStar: true,
          bio: 'All-State outside hitter with an aggressive jump serve.'
        },
        {
          id: 'ath_vb_02',
          categoryId: 'cat_volleyball',
          firstName: 'Chloe',
          lastName: 'Dubois',
          jerseyNo: 12,
          position: 'Setter',
          yearLevel: 'Senior',
          dateOfBirth: '2003-09-12',
          heightCm: 176,
          weightKg: 64,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(150),
          stats: { kills: 1.2, blocks: 0.5, aces: 28, digs: 4.1 },
          topStats: { digs: 4.1, aces: 28 },
          isStar: false,
          bio: 'Floor captain with over 1,800 career varsity assists.'
        },
        {
          id: 'ath_vb_03',
          categoryId: 'cat_volleyball',
          firstName: 'Sienna',
          lastName: 'Torres',
          jerseyNo: 4,
          position: 'Middle Blocker',
          yearLevel: 'Freshman',
          dateOfBirth: '2006-04-02',
          heightCm: 189,
          weightKg: 73,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(-10), // expired!
          stats: { kills: 2.9, blocks: 1.8, aces: 12, digs: 1.4 },
          topStats: { blocks: 1.8 },
          isStar: false,
          bio: 'Rookie standout leading freshman class in net blocks.'
        },
        {
          id: 'ath_vb_04',
          categoryId: 'cat_volleyball',
          firstName: 'Aria',
          lastName: 'Patel',
          jerseyNo: 2,
          position: 'Libero',
          yearLevel: 'Sophomore',
          dateOfBirth: '2005-08-30',
          heightCm: 168,
          weightKg: 58,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(140),
          stats: { kills: 0.1, blocks: 0.1, aces: 18, digs: 5.6 },
          topStats: { digs: 5.6 },
          isStar: false,
          bio: 'Quick defensive specialist holding 94% reception rate.'
        },

        // --- Soccer ---
        {
          id: 'ath_soc_01',
          categoryId: 'cat_soccer',
          gender: 'Male',
          firstName: 'Mateo',
          lastName: 'Silva',
          jerseyNo: 10,
          position: 'Attacking Midfielder',
          yearLevel: 'Senior',
          dateOfBirth: '2003-12-14',
          heightCm: 178,
          weightKg: 74,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(240),
          stats: { goals: 14, assists: 11, sog: 38, cleanSheets: 0 },
          topStats: { goals: 14, assists: 11 },
          isStar: true,
          bio: 'Conference player of the year candidate and free-kick master.'
        },
        {
          id: 'ath_soc_02',
          categoryId: 'cat_soccer',
          firstName: 'Lucas',
          lastName: 'Kovacs',
          jerseyNo: 1,
          position: 'Goalkeeper',
          yearLevel: 'Junior',
          dateOfBirth: '2004-04-05',
          heightCm: 191,
          weightKg: 85,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(190),
          stats: { goals: 0, assists: 1, sog: 0, cleanSheets: 9 },
          topStats: { cleanSheets: 9 },
          isStar: false,
          bio: 'Starting keeper conceding only 0.65 goals per match.'
        },
        {
          id: 'ath_soc_03',
          categoryId: 'cat_soccer',
          firstName: 'Brandon',
          lastName: 'Reid',
          jerseyNo: 9,
          position: 'Striker',
          yearLevel: 'Sophomore',
          dateOfBirth: '2005-07-17',
          heightCm: 185,
          weightKg: 80,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(160),
          stats: { goals: 9, assists: 4, sog: 29, cleanSheets: 0 },
          topStats: { goals: 9 },
          isStar: false,
          bio: 'Pacey forward known for clinical counter-attacking runs.'
        },
        {
          id: 'ath_soc_04',
          categoryId: 'cat_soccer',
          firstName: 'Tariq',
          lastName: 'Al-Mansoor',
          jerseyNo: 4,
          position: 'Center Back',
          yearLevel: 'Freshman',
          dateOfBirth: '2006-02-11',
          heightCm: 188,
          weightKg: 82,
          status: 'Active',
          clearanceState: 'Pending',
          validUntil: getOffsetDate(300),
          stats: { goals: 2, assists: 2, sog: 6, cleanSheets: 6 },
          topStats: { sog: 6 },
          isStar: false,
          bio: 'Physical center back commanding the central defensive zone.'
        },

        // --- Swimming ---
        {
          id: 'ath_swm_01',
          categoryId: 'cat_swimming',
          gender: 'Female',
          firstName: 'Emma',
          lastName: 'Vanderbilt',
          jerseyNo: 18,
          position: 'Sprint Freestyle',
          yearLevel: 'Senior',
          dateOfBirth: '2004-05-19',
          heightCm: 179,
          weightKg: 66,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(175),
          stats: { time50m: 22.84, time100mFly: 53.12, medalsGold: 6, ptsScored: 142 },
          topStats: { time50m: 22.84, medalsGold: 6 },
          isStar: true,
          bio: 'Olympic trials qualifier holding university records in 50m & 100m.'
        },
        {
          id: 'ath_swm_02',
          categoryId: 'cat_swimming',
          gender: 'Male',
          firstName: 'Nathan',
          lastName: 'Frost',
          jerseyNo: 22,
          position: 'Butterfly / IM',
          yearLevel: 'Junior',
          dateOfBirth: '2004-10-08',
          heightCm: 188,
          weightKg: 81,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(130),
          stats: { time50m: 23.45, time100mFly: 51.68, medalsGold: 4, ptsScored: 118 },
          topStats: { time100mFly: 51.68, medalsGold: 4 },
          isStar: false,
          bio: 'Gold medalist in regional 100m Butterfly invitational.'
        },
        {
          id: 'ath_swm_03',
          categoryId: 'cat_swimming',
          gender: 'Female',
          firstName: 'Grace',
          lastName: 'Kim',
          jerseyNo: 11,
          position: 'Backstroke',
          yearLevel: 'Sophomore',
          dateOfBirth: '2005-03-27',
          heightCm: 174,
          weightKg: 62,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(160),
          stats: { time50m: 24.12, time100mFly: 56.40, medalsGold: 2, ptsScored: 86 },
          topStats: { medalsGold: 2 },
          isStar: false,
          bio: 'Anchor swimmer for the women’s 400m medley relay squad.'
        },
        {
          id: 'ath_swm_04',
          categoryId: 'cat_swimming',
          gender: 'Male',
          firstName: 'Liam',
          lastName: 'O’Connor',
          jerseyNo: 5,
          position: 'Breaststroke',
          yearLevel: 'Freshman',
          dateOfBirth: '2006-09-01',
          heightCm: 184,
          weightKg: 78,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(220),
          stats: { time50m: 24.90, time100mFly: 58.10, medalsGold: 1, ptsScored: 54 },
          topStats: { ptsScored: 54 },
          isStar: false,
          bio: 'Promising freshman breaststroke specialist with fast kick tempo.'
        },

        // --- Track & Field ---
        {
          id: 'ath_trk_01',
          categoryId: 'cat_track',
          gender: 'Male',
          firstName: 'Tomas',
          lastName: 'Okafor',
          jerseyNo: 12,
          position: 'Sprinter (100m/200m)',
          yearLevel: 'Junior',
          dateOfBirth: '2004-02-14',
          heightCm: 185,
          weightKg: 79,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(190),
          stats: { time100m: 10.14, longJump: 7.62, time400m: 46.20, personalBests: 5 },
          topStats: { time100m: 10.14, personalBests: 5 },
          isStar: true,
          bio: 'Reigning collegiate 100m champion running sub-10.20.'
        },
        {
          id: 'ath_trk_02',
          categoryId: 'cat_track',
          gender: 'Female',
          firstName: 'Leila',
          lastName: 'Haddad',
          jerseyNo: 24,
          position: 'Hurdles / 400m',
          yearLevel: 'Senior',
          dateOfBirth: '2003-11-29',
          heightCm: 175,
          weightKg: 61,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(140),
          stats: { time100m: 11.45, longJump: 6.12, time400m: 52.80, personalBests: 4 },
          topStats: { time400m: 52.80 },
          isStar: false,
          bio: 'Record holder in 400m hurdles with exceptional pace judgment.'
        },
        {
          id: 'ath_trk_03',
          categoryId: 'cat_track',
          gender: 'Male',
          firstName: 'Devon',
          lastName: 'Brooks',
          jerseyNo: 8,
          position: 'Long Jump / Triple Jump',
          yearLevel: 'Sophomore',
          dateOfBirth: '2005-06-03',
          heightCm: 186,
          weightKg: 76,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(180),
          stats: { time100m: 10.82, longJump: 7.84, time400m: 49.10, personalBests: 3 },
          topStats: { longJump: 7.84 },
          isStar: false,
          bio: 'Conference gold medalist in Men’s Outdoor Long Jump.'
        },
        {
          id: 'ath_trk_04',
          categoryId: 'cat_track',
          gender: 'Female',
          firstName: 'Kaitlyn',
          lastName: 'Russo',
          jerseyNo: 16,
          position: 'Middle Distance',
          yearLevel: 'Freshman',
          dateOfBirth: '2006-01-15',
          heightCm: 170,
          weightKg: 55,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(210),
          stats: { time100m: 12.30, longJump: 5.40, time400m: 55.40, personalBests: 2 },
          topStats: { time400m: 55.40 },
          isStar: false,
          bio: 'Freshman phenom competing in 400m and 800m events.'
        },

        // --- Tennis ---
        {
          id: 'ath_ten_01',
          categoryId: 'cat_tennis',
          gender: 'Male',
          firstName: 'Sebastian',
          lastName: 'Cruz',
          jerseyNo: 1,
          position: 'Singles #1',
          yearLevel: 'Senior',
          dateOfBirth: '2003-08-20',
          heightCm: 186,
          weightKg: 78,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(200),
          stats: { aces: 88, firstServePct: 68.4, breakPoints: 54.2, matchesWon: 18 },
          topStats: { aces: 88, matchesWon: 18 },
          isStar: true,
          bio: 'Top-seeded singles champion with an undefeated home record.'
        },
        {
          id: 'ath_ten_02',
          categoryId: 'cat_tennis',
          gender: 'Female',
          firstName: 'Ananya',
          lastName: 'Sharma',
          jerseyNo: 5,
          position: 'Singles #2',
          yearLevel: 'Junior',
          dateOfBirth: '2004-12-05',
          heightCm: 172,
          weightKg: 60,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(150),
          stats: { aces: 45, firstServePct: 72.1, breakPoints: 61.0, matchesWon: 15 },
          topStats: { firstServePct: 72.1, matchesWon: 15 },
          isStar: false,
          bio: 'Baseline strategist known for relentless consistency.'
        },
        {
          id: 'ath_ten_03',
          categoryId: 'cat_tennis',
          gender: 'Male',
          firstName: 'Julian',
          lastName: 'Mercer',
          jerseyNo: 14,
          position: 'Doubles Specialist',
          yearLevel: 'Sophomore',
          dateOfBirth: '2005-05-14',
          heightCm: 190,
          weightKg: 82,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(180),
          stats: { aces: 62, firstServePct: 65.0, breakPoints: 48.5, matchesWon: 12 },
          topStats: { aces: 62 },
          isStar: false,
          bio: 'Net specialist with dominant reflex volleys and overhead smashes.'
        },
        {
          id: 'ath_ten_04',
          categoryId: 'cat_tennis',
          gender: 'Female',
          firstName: 'Valerie',
          lastName: 'Fontaine',
          jerseyNo: 9,
          position: 'Singles / Doubles',
          yearLevel: 'Freshman',
          dateOfBirth: '2006-03-10',
          heightCm: 175,
          weightKg: 63,
          status: 'Active',
          clearanceState: 'Cleared',
          validUntil: getOffsetDate(230),
          stats: { aces: 38, firstServePct: 69.5, breakPoints: 50.0, matchesWon: 10 },
          topStats: { firstServePct: 69.5 },
          isStar: false,
          bio: 'Aggressive left-handed server rising in national collegiate rankings.'
        }
      ];
      window.VH.storage.set(window.VH.CONFIG.STORAGE_KEYS.ATHLETES, athletes);

      // 4. Game Schedules (Past completed games & upcoming matchups, with explicit Men's/Women's division)
      const games = [
        // Past Games (Completed with Scores)
        {
          id: 'game_01',
          categoryId: 'cat_basketball',
          division: "Men's",
          homeTeam: 'Apex Titans',
          awayTeam: 'Coast Mariners',
          opponent: 'Coast Mariners',
          homeScore: 84,
          awayScore: 78,
          status: 'Completed',
          date: getOffsetDate(-6),
          time: '19:00',
          venue: 'Apex Fieldhouse Arena'
        },
        {
          id: 'game_02',
          categoryId: 'cat_volleyball',
          division: "Women's",
          homeTeam: 'Apex Spikers',
          awayTeam: 'Valley Phoenix',
          opponent: 'Valley Phoenix',
          homeScore: 3,
          awayScore: 1,
          status: 'Completed',
          date: getOffsetDate(-4),
          time: '18:00',
          venue: 'Court Pavilion Court 1'
        },
        {
          id: 'game_03',
          categoryId: 'cat_soccer',
          division: "Men's",
          homeTeam: 'Apex Strikers',
          awayTeam: 'Metro Rangers',
          opponent: 'Metro Rangers',
          homeScore: 2,
          awayScore: 0,
          status: 'Completed',
          date: getOffsetDate(-3),
          time: '16:00',
          venue: 'University Stadium'
        },
        {
          id: 'game_04',
          categoryId: 'cat_tennis',
          division: "Women's",
          homeTeam: 'Apex Racquets',
          awayTeam: 'State Cougars',
          opponent: 'State Cougars',
          homeScore: 5,
          awayScore: 2,
          status: 'Completed',
          date: getOffsetDate(-2),
          time: '14:00',
          venue: 'Varsity Tennis Center'
        },

        // Upcoming Games (Scheduled)
        {
          id: 'game_05',
          categoryId: 'cat_basketball',
          division: "Men's",
          homeTeam: 'APEX',
          awayTeam: 'Summit Timberwolves',
          opponent: 'Summit Timberwolves',
          status: 'Scheduled',
          date: '2026-11-24',
          time: '19:30',
          venue: 'Apex Dome'
        },
        {
          id: 'game_06',
          categoryId: 'cat_volleyball',
          division: "Women's",
          homeTeam: 'APEX',
          awayTeam: 'Coastal Mariners',
          opponent: 'Coastal Mariners',
          status: 'Scheduled',
          date: '2026-11-26',
          time: '18:30',
          venue: 'Apex Dome'
        },
        {
          id: 'game_07',
          categoryId: 'cat_swimming',
          division: "Women's",
          homeTeam: 'Apex Waves',
          awayTeam: 'Conference Quad Meet',
          opponent: 'Tri-State Invitational',
          status: 'Scheduled',
          date: getOffsetDate(5),
          time: '09:00',
          venue: 'Apex Natatorium'
        },
        {
          id: 'game_08',
          categoryId: 'cat_track',
          division: "Men's",
          homeTeam: 'Apex Harriers',
          awayTeam: 'Regional Classic',
          opponent: 'Intercollegiate Invitational',
          status: 'Scheduled',
          date: getOffsetDate(7),
          time: '10:00',
          venue: 'Memorial Track Oval'
        },
        {
          id: 'game_09',
          categoryId: 'cat_soccer',
          division: "Men's",
          homeTeam: 'Summit FC',
          awayTeam: 'Apex Strikers',
          opponent: 'Summit FC',
          status: 'Scheduled',
          date: getOffsetDate(9),
          time: '15:00',
          venue: 'Highland Park Field'
        }
      ];
      window.VH.storage.set(window.VH.CONFIG.STORAGE_KEYS.GAMES, games);

      // 5. News & Announcements
      const news = [
        {
          id: 'news_01',
          title: 'Jordan Hayes Crowned Conference Player of the Week',
          category: 'Basketball',
          date: '2026-11-20',
          publishedAt: '2026-11-20',
          author: 'Sports Information Desk',
          image: 'assets/news-basketball.jpg',
          excerpt: 'Apex State University guard Jordan Hayes has been named Conference Player of the Week following a dominant offensive display on Saturday. Hayes shot 58% from the field...',
          content: 'Apex State University guard Jordan Hayes has been named Conference Player of the Week following a dominant offensive display on Saturday. Hayes shot 58% from the field and spearheaded a decisive 14-2 fourth-quarter run that secured the victory against the Mariners. Hayes finished with 28 points, 9 assists, and 4 steals, orchestrating the offense with veteran poise and defensive pressure.'
        },
        {
          id: 'news_02',
          title: "Women's Volleyball Advances to Regional Quarterfinals",
          category: 'Volleyball',
          date: '2026-11-17',
          publishedAt: '2026-11-17',
          author: 'Varsity Press',
          image: 'assets/news-volleyball.jpg',
          excerpt: "The Apex Spikers demonstrated tactical precision at Court Pavilion, defeating Valley Phoenix 3 sets to 1. Head Coach Elena Rostova praised the team's service reception...",
          content: "The Apex Spikers demonstrated tactical precision at Court Pavilion, defeating Valley Phoenix 3 sets to 1. Head Coach Elena Rostova praised the team's service reception and front-court blocking scheme. Star outside hitter Maya Lin registered 18 kills and 14 digs, anchoring the squad as they prepare to travel for the Regional Quarterfinals this upcoming weekend."
        },
        {
          id: 'news_03',
          title: 'Athletic Department Renews Medical Clearance Protocol',
          category: 'Administration',
          date: '2026-11-12',
          publishedAt: '2026-11-12',
          author: 'Dean of Athletics',
          image: 'assets/news-medical.jpg',
          excerpt: 'Apex State Athletics has reaffirmed its strict health protocol. Athletes must possess an Active status and valid clinical clearance to partake in varsity practices...',
          content: 'Apex State Athletics has reaffirmed its strict health protocol. Athletes must possess an Active status and valid clinical clearance to partake in varsity practices and conference competitions. The Sports Medicine clinic has expanded walk-in biometric and cardiology review hours for student-athletes across all six sports divisions.'
        }
      ];
      window.VH.storage.set(window.VH.CONFIG.STORAGE_KEYS.NEWS, news);

      // 6. Pre-calculate & Store Standings
      const standingsMap = {};
      categories.forEach(function(cat) {
        if (window.VH.services.standings) {
          standingsMap[cat.id] = window.VH.services.standings.calculateFromGames(games, cat.id, cat.teamName);
        }
      });
      window.VH.storage.set(window.VH.CONFIG.STORAGE_KEYS.STANDINGS, standingsMap);

      // 7. Initial Featured Players for Viewer Home Carousel (Matching Design Showcase)
      const featuredPlayers = [
        {
          id: 'feat_03',
          athleteId: 'ath_soc_01',
          categoryId: 'cat_soccer',
          performanceTitle: 'Golden Boot Contender & Playmaker',
          performanceHighlight: '12 Goals • 9 Assists • 3 Game Winners',
          performanceStats: [
            { label: 'Goals', value: '12' },
            { label: 'Assists', value: '9' },
            { label: 'Shots', value: '46' },
            { label: 'Shot%', value: '26.1%' }
          ],
          quoteOrNotes: 'Notched a hat-trick and assisted the stoppage...',
          order: 1,
          active: true
        },
        {
          id: 'feat_01',
          athleteId: 'ath_bb_01',
          categoryId: 'cat_basketball',
          performanceTitle: 'Conference Scoring & Playmaking Leader',
          performanceHighlight: '24.5 PPG • 7.8 APG • 48.6% FG',
          performanceStats: [
            { label: 'PPG', value: '24.5' },
            { label: 'APG', value: '7.8' },
            { label: 'RPG', value: '5.2' },
            { label: 'FG%', value: '48.6%' }
          ],
          quoteOrNotes: 'Led the team with 34 points and 8 assists.',
          order: 2,
          active: true
        },
        {
          id: 'feat_02',
          athleteId: 'ath_vb_01',
          categoryId: 'cat_volleyball',
          performanceTitle: 'Regional Spike Leader & Defense Anchor',
          performanceHighlight: '18.4 Kills • 14.2 Digs • .342 Hit%',
          performanceStats: [
            { label: 'Kills', value: '18.4' },
            { label: 'Digs', value: '14.2' },
            { label: 'Aces', value: '2.8' },
            { label: 'Hit%', value: '.342' }
          ],
          quoteOrNotes: 'Dominant showing in the 5-set victory over rival.',
          order: 3,
          active: true
        }
      ];
      window.VH.storage.set(window.VH.CONFIG.STORAGE_KEYS.FEATURED_PLAYERS || 'vh.v1.featured_players', featuredPlayers);

      // 8. Mark as Seeded
      window.VH.storage.set(window.VH.CONFIG.STORAGE_KEYS.SEEDED, true);
      console.log('[VarsityHub] Demo dataset successfully seeded.');
      return true;
    }
  };

})(window);
