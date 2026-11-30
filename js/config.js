/**
 * VarsityHub - Global Configuration & Constants (config.js)
 * Architecture: Classic script tag, attached to window.VH
 * Strict Light Mode Bento Design Tokens & System Schemas
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  window.VH.CONFIG = {
    APP_NAME: 'VarsityHub',
    APP_VERSION: '1.0.0',
    INSTITUTION: 'Apex State University',
    TAGLINE: 'School Athlete & Event Management System',

    // Strict LocalStorage Keys Schema (vh.v1.<entity>)
    STORAGE_KEYS: {
      PREFIX: 'vh.v1.',
      SITE: 'vh.v1.site',
      CATEGORIES: 'vh.v1.categories',
      ATHLETES: 'vh.v1.athletes',
      COACHES: 'vh.v1.coaches',
      GAMES: 'vh.v1.games',
      STANDINGS: 'vh.v1.standings',
      NEWS: 'vh.v1.news',
      FEATURED_PLAYERS: 'vh.v1.featured_players',
      SETTINGS: 'vh.v1.settings',
      AUTH: 'vh.v1.auth_session',
      SEEDED: 'vh.v1.is_seeded'
    },

    // Strict Visual Identity Tokens (DEFAULT LIGHT MODE & NO GLASSMORPHISM)
    THEME: {
      BG_MAIN: '#F5F7F5',           // Milk White main app background
      CARD_LIGHT: '#FFFFFF',        // Pure White card surface
      PRIMARY_DARK: '#1E2E26',      // High-contrast Dark Green for text, dark cards & buttons
      BORDER_HAIRLINE: 'rgba(30, 46, 38, 0.15)', // 1px solid hairline border
      BORDER_RADIUS_CARD: '32px',   // Rigid solid-card Bento border radius
      BORDER_RADIUS_PILL: '50px',   // Strict pill containers for nav, tags, buttons
      PADDING_CARD: '40px',         // Generous inner card padding
      FONT_HEADINGS: "'Playfair Display', Georgia, serif",
      FONT_UI: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    },

    // 7 Core Sports Categories
    DEFAULT_CATEGORIES: [
      {
        id: 'cat_basketball',
        name: 'Basketball',
        gender: "Men's & Women's",
        code: 'BB',
        icon: 'basketball',
        teamName: 'Apex Titans',
        image: 'assets/news-basketball.jpg',
        gradient: 'linear-gradient(145deg, #1E3828 0%, #0D1812 100%)',
        description: 'Fast-paced collegiate court basketball competing in Division 1 State Conference.',
        statSchema: [
          { key: 'ppg', label: 'Points Per Game', short: 'PPG', unit: '', type: 'number', step: 0.1, min: 0, max: 100 },
          { key: 'rpg', label: 'Rebounds Per Game', short: 'RPG', unit: '', type: 'number', step: 0.1, min: 0, max: 50 },
          { key: 'apg', label: 'Assists Per Game', short: 'APG', unit: '', type: 'number', step: 0.1, min: 0, max: 30 },
          { key: 'fgPct', label: 'Field Goal %', short: 'FG%', unit: '%', type: 'number', step: 0.1, min: 0, max: 100 }
        ]
      },
      {
        id: 'cat_volleyball',
        name: 'Volleyball',
        gender: "Women's",
        code: 'VB',
        icon: 'volleyball',
        teamName: 'Apex Spikers',
        image: 'assets/news-volleyball.jpg',
        gradient: 'linear-gradient(145deg, #1A3425 0%, #0B1711 100%)',
        description: 'Championship-caliber varsity volleyball featuring tactical rotations and explosive offense.',
        statSchema: [
          { key: 'kills', label: 'Kills Per Set', short: 'K/S', unit: '', type: 'number', step: 0.1, min: 0, max: 30 },
          { key: 'blocks', label: 'Blocks Per Set', short: 'B/S', unit: '', type: 'number', step: 0.1, min: 0, max: 20 },
          { key: 'aces', label: 'Service Aces', short: 'ACES', unit: '', type: 'number', step: 1, min: 0, max: 100 },
          { key: 'digs', label: 'Digs Per Set', short: 'D/S', unit: '', type: 'number', step: 0.1, min: 0, max: 40 }
        ]
      },
      {
        id: 'cat_football',
        name: 'Football',
        gender: "Men's",
        code: 'FB',
        icon: 'football',
        teamName: 'Apex Guardians',
        image: 'assets/sports-football.jpg',
        gradient: 'linear-gradient(145deg, #1C3325 0%, #0C1610 100%)',
        description: 'Championship intercollegiate American football program competing in Division 1 gridiron fixtures.',
        statSchema: [
          { key: 'passingYds', label: 'Passing Yards', short: 'PASS YDS', unit: 'yds', type: 'number', step: 1, min: 0, max: 600 },
          { key: 'rushingYds', label: 'Rushing Yards', short: 'RUSH YDS', unit: 'yds', type: 'number', step: 1, min: 0, max: 400 },
          { key: 'touchdowns', label: 'Touchdowns', short: 'TD', unit: '', type: 'number', step: 1, min: 0, max: 10 },
          { key: 'tackles', label: 'Total Tackles', short: 'TCKL', unit: '', type: 'number', step: 1, min: 0, max: 30 }
        ]
      },
      {
        id: 'cat_track',
        name: 'Track & Field',
        gender: 'Co-Ed Athletics',
        code: 'TRK',
        icon: 'running',
        teamName: 'Apex Harriers',
        image: 'assets/sports-track.jpg',
        gradient: 'linear-gradient(145deg, #193627 0%, #0C1711 100%)',
        description: 'Sprint, middle-distance, and field event athletics competing in regional invitationals.',
        statSchema: [
          { key: 'time100m', label: '100m Sprint', short: '100M', unit: 's', type: 'number', step: 0.01, min: 9, max: 30 },
          { key: 'longJump', label: 'Long Jump Mark', short: 'LJ', unit: 'm', type: 'number', step: 0.01, min: 3, max: 10 },
          { key: 'time400m', label: '400m Sprint', short: '400M', unit: 's', type: 'number', step: 0.01, min: 40, max: 120 },
          { key: 'personalBests', label: 'Personal Records', short: 'PRs', unit: '', type: 'number', step: 1, min: 0, max: 20 }
        ]
      },
      {
        id: 'cat_soccer',
        name: 'Soccer',
        gender: "Men's & Women's",
        code: 'SOC',
        icon: 'soccer',
        teamName: 'Apex Strikers',
        image: 'assets/hero-athletes.jpg',
        gradient: 'linear-gradient(145deg, #1E3527 0%, #0D1912 100%)',
        description: 'Intercollegiate 11-a-side association football focusing on tactical discipline and endurance.',
        statSchema: [
          { key: 'goals', label: 'Goals Scored', short: 'GOALS', unit: '', type: 'number', step: 1, min: 0, max: 100 },
          { key: 'assists', label: 'Assists', short: 'AST', unit: '', type: 'number', step: 1, min: 0, max: 100 },
          { key: 'sog', label: 'Shots on Goal', short: 'SOG', unit: '', type: 'number', step: 1, min: 0, max: 200 },
          { key: 'cleanSheets', label: 'Clean Sheets', short: 'CS', unit: '', type: 'number', step: 1, min: 0, max: 50 }
        ]
      },
      {
        id: 'cat_swimming',
        name: 'Swimming',
        gender: 'Co-Ed Aquatics',
        code: 'SWM',
        icon: 'swimming',
        teamName: 'Apex Waves',
        image: 'assets/stadium-facility.jpg',
        gradient: 'linear-gradient(145deg, #163235 0%, #0B191B 100%)',
        description: 'Olympic-standard 50m competitive swim squad specializing in freestyle, butterfly, and relays.',
        statSchema: [
          { key: 'time50m', label: '50m Freestyle', short: '50M', unit: 's', type: 'number', step: 0.01, min: 18, max: 120 },
          { key: 'time100mFly', label: '100m Butterfly', short: '100M FLY', unit: 's', type: 'number', step: 0.01, min: 40, max: 180 },
          { key: 'medalsGold', label: 'Gold Medals', short: 'GOLD', unit: '', type: 'number', step: 1, min: 0, max: 50 },
          { key: 'ptsScored', label: 'Meet Points Scored', short: 'PTS', unit: '', type: 'number', step: 1, min: 0, max: 500 }
        ]
      },
      {
        id: 'cat_tennis',
        name: 'Tennis',
        gender: "Men's & Women's",
        code: 'TEN',
        icon: 'tennis',
        teamName: 'Apex Racquets',
        image: 'assets/team-huddle.jpg',
        gradient: 'linear-gradient(145deg, #203828 0%, #0E1A13 100%)',
        description: 'Singles and doubles intercollegiate tennis emphasizing baseline consistency and serve speed.',
        statSchema: [
          { key: 'aces', label: 'Serve Aces', short: 'ACES', unit: '', type: 'number', step: 1, min: 0, max: 200 },
          { key: 'firstServePct', label: '1st Serve %', short: '1ST SRV', unit: '%', type: 'number', step: 0.1, min: 0, max: 100 },
          { key: 'breakPoints', label: 'Break Points Converted', short: 'BP%', unit: '%', type: 'number', step: 0.1, min: 0, max: 100 },
          { key: 'matchesWon', label: 'Matches Won', short: 'WON', unit: '', type: 'number', step: 1, min: 0, max: 100 }
        ]
      }
    ],

    // Gradient Presets for Category Cards
    GRADIENT_PRESETS: [
      { id: 'emerald-varsity', label: 'Emerald Varsity', value: 'linear-gradient(145deg, #1E3828 0%, #0D1812 100%)' },
      { id: 'deep-pine', label: 'Deep Pine', value: 'linear-gradient(145deg, #163022 0%, #0A140E 100%)' },
      { id: 'athletic-moss', label: 'Athletic Moss', value: 'linear-gradient(145deg, #254432 0%, #0F1C15 100%)' },
      { id: 'midnight-slate', label: 'Midnight Slate', value: 'linear-gradient(145deg, #1E2830 0%, #0B1116 100%)' },
      { id: 'aquatic-teal', label: 'Aquatic Teal', value: 'linear-gradient(145deg, #163838 0%, #091A1A 100%)' },
      { id: 'apex-charcoal', label: 'Apex Charcoal', value: 'linear-gradient(145deg, #2A332E 0%, #111613 100%)' }
    ],

    // Default Academic & Athletic Year
    CURRENT_SEASON: '2026-2027 Season',
    CONFERENCE_NAME: 'State Collegiate Athletic Association (SCAA)'
  };

})(window);
