const express = require('express');
const contractController = require('../controllers/contract.controller');
const versionController = require('../controllers/version.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  createContractSchema,
  updateContractSchema,
  listContractsSchema,
  idParamSchema,
  versionParamSchema,
  compareQuerySchema,
} = require('../validators/contract.validator');

const router = express.Router();

router.use(authenticate);

router.post('/', validate(createContractSchema), contractController.create);
router.get('/export', validate(listContractsSchema), contractController.exportCsv);
router.get('/', validate(listContractsSchema), contractController.list);
router.get('/:id', validate(idParamSchema), contractController.getById);
router.patch('/:id', validate(updateContractSchema), contractController.update);
router.delete('/:id', validate(idParamSchema), contractController.remove);

router.get('/:id/activity', validate(idParamSchema), versionController.activity);
router.get('/:id/versions/compare', validate(compareQuerySchema), versionController.compare);
router.get('/:id/versions', validate(idParamSchema), versionController.list);
router.get('/:id/versions/:version', validate(versionParamSchema), versionController.getOne);

module.exports = router;
