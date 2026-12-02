/**
 * LANGUAGE LAB: THE CLOSURE OBSERVATORY
 * Storage and Activity Analytics Engine
 * Manages localStorage persistence and dynamic metrics
 */

(function (window) {
  'use strict';

  const STORAGE_KEY_STATS = 'langlab_closure_stats_v1';
  const STORAGE_KEY_LOGS = 'langlab_closure_activity_v1';
  const STORAGE_KEY_PREFS = 'langlab_closure_prefs_v1';

  const defaultStats = {
    operationsTotal: 0,
    rlOperations: 0,
    cfgOperations: 0,
    stringsAccepted: 0,
    stringsRejected: 0,
    quizScore: null,
    quizTotal: 10,
    quizAttempts: 0,
    lastActive: Date.now()
  };

  const StorageManager = {
    getStats() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_STATS);
        if (!raw) {
          this.saveStats(defaultStats);
          return { ...defaultStats };
        }
        return { ...defaultStats, ...JSON.parse(raw) };
      } catch (e) {
        console.warn('LocalStorage error reading stats:', e);
        return { ...defaultStats };
      }
    },

    saveStats(stats) {
      try {
        localStorage.setItem(STORAGE_KEY_STATS, JSON.stringify(stats));
        window.dispatchEvent(new CustomEvent('langlab:stats-updated', { detail: stats }));
      } catch (e) {
        console.warn('LocalStorage error saving stats:', e);
      }
    },

    incrementStat(key, amount = 1) {
      const stats = this.getStats();
      if (typeof stats[key] === 'number') {
        stats[key] += amount;
      }
      stats.operationsTotal = (stats.rlOperations || 0) + (stats.cfgOperations || 0);
      stats.lastActive = Date.now();
      this.saveStats(stats);
      return stats;
    },

    logOperation(type, title, detail, badge = 'RL') {
      const stats = this.getStats();
      if (type === 'RL') {
        stats.rlOperations = (stats.rlOperations || 0) + 1;
      } else if (type === 'CFG') {
        stats.cfgOperations = (stats.cfgOperations || 0) + 1;
      }
      stats.operationsTotal = (stats.rlOperations || 0) + (stats.cfgOperations || 0);
      stats.lastActive = Date.now();
      this.saveStats(stats);

      const logs = this.getActivity();
      const newEntry = {
        id: 'act_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        dateStr: new Date().toLocaleDateString(),
        type,
        title,
        detail,
        badge
      };

      logs.unshift(newEntry);
      // Keep up to 40 recent items
      if (logs.length > 40) logs.length = 40;

      try {
        localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(logs));
        window.dispatchEvent(new CustomEvent('langlab:activity-updated', { detail: newEntry }));
      } catch (e) {
        console.warn('LocalStorage error saving activity:', e);
      }

      return newEntry;
    },

    logSimulation(inputString, isAccepted, dfaName = 'Automaton') {
      const stats = this.getStats();
      if (isAccepted) {
        stats.stringsAccepted = (stats.stringsAccepted || 0) + 1;
      } else {
        stats.stringsRejected = (stats.stringsRejected || 0) + 1;
      }
      stats.lastActive = Date.now();
      this.saveStats(stats);

      this.logOperation(
        'SIM',
        `Simulated "${inputString || 'ε'}" on ${dfaName}`,
        isAccepted ? 'String Accepted (Reached Final State)' : 'String Rejected (Ended in Non-Final State)',
        isAccepted ? 'ACCEPTED' : 'REJECTED'
      );
    },

    saveQuizResult(score, total = 10) {
      const stats = this.getStats();
      stats.quizScore = score;
      stats.quizTotal = total;
      stats.quizAttempts = (stats.quizAttempts || 0) + 1;
      stats.lastActive = Date.now();
      this.saveStats(stats);

      this.logOperation(
        'QUIZ',
        `Completed Theory Assessment`,
        `Scored ${score}/${total} (${Math.round((score / total) * 100)}%)`,
        `${Math.round((score / total) * 100)}%`
      );
    },

    getActivity(limit = 20) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_LOGS);
        if (!raw) return [];
        const logs = JSON.parse(raw);
        return Array.isArray(logs) ? logs.slice(0, limit) : [];
      } catch (e) {
        console.warn('LocalStorage error reading activity:', e);
        return [];
      }
    },

    resetAll() {
      try {
        localStorage.removeItem(STORAGE_KEY_STATS);
        localStorage.removeItem(STORAGE_KEY_LOGS);
        this.saveStats(defaultStats);
        window.dispatchEvent(new CustomEvent('langlab:activity-updated', { detail: null }));
        return true;
      } catch (e) {
        console.warn('LocalStorage reset error:', e);
        return false;
      }
    }
  };

  window.StorageManager = StorageManager;
})(window);

