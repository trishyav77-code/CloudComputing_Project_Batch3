const express = require('express');
const router = express.Router();
const { requireAuth, requireTenant, requireOwner } = require('../middleware/auth');
const tenantController = require('../controllers/tenantController');

router.post('/tenants', requireAuth, tenantController.createTenant);
router.get('/tenants/me', requireAuth, requireTenant, tenantController.getMyTenant);
router.post('/tenants/invite', requireAuth, requireTenant, requireOwner, tenantController.createInviteCode);
router.post('/tenants/join', requireAuth, tenantController.joinTenant);
router.get('/members', requireAuth, requireTenant, tenantController.getMembers);

module.exports = router;
