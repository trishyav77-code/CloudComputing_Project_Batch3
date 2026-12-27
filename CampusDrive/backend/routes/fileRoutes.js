const express = require('express');
const multer = require('multer');
const router = express.Router();
const constants = require('../config/constants');
const { requireAuth, requireTenant } = require('../middleware/auth');
const fileController = require('../controllers/fileController');
const shareController = require('../controllers/shareController');

// In-memory upload buffer — no permanent local disk storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: constants.TENANT_QUOTA_BYTES,
  },
});

router.post('/files/upload', requireAuth, requireTenant, upload.single('file'), fileController.uploadFile);
router.get('/files', requireAuth, requireTenant, fileController.listFiles);
router.get('/files/:id', requireAuth, requireTenant, fileController.getFileById);
router.get('/files/:id/download', requireAuth, requireTenant, fileController.downloadFile);
router.delete('/files/:id', requireAuth, requireTenant, fileController.deleteFile);

// Versioning
router.get('/files/:id/versions', requireAuth, requireTenant, fileController.getFileVersions);
router.post('/files/:id/restore/:versionId', requireAuth, requireTenant, fileController.restoreFileVersion);

// Sharing (authenticated)
router.post('/files/:id/share', requireAuth, requireTenant, shareController.createShareLink);
router.get('/share/manage', requireAuth, requireTenant, shareController.listShareLinks);

// Storage usage
router.get('/storage/usage', requireAuth, requireTenant, fileController.getStorageUsage);

module.exports = router;
