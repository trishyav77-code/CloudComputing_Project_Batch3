const express = require('express');
const router = express.Router();
const { execSync } = require('child_process');
const { requireAuth, requireTenant } = require('../middleware/auth');
const activityController = require('../controllers/activityController');
const shareController = require('../controllers/shareController');

function resolveCommitHash() {
  if (process.env.COMMIT_HASH) return process.env.COMMIT_HASH;
  if (process.env.RENDER_GIT_COMMIT) return process.env.RENDER_GIT_COMMIT;
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'unknown';
  }
}

router.get('/health', (_req, res) => {
  res.json({
    roll_no: process.env.ROLL_NO || 'YOUR_ROLL_NUMBER',
    problem: 3,
    commit: resolveCommitHash(),
  });
});

// Public share link resolution (no auth required)
router.get('/share/:token', shareController.resolveShareLink);

// Authenticated activity log
router.get('/activities', requireAuth, requireTenant, activityController.listActivities);

module.exports = router;
