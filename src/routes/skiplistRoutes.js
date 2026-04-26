const express = require('express');
const router = express.Router();
const controller = require('../controllers/skiplistController');

router.post('/insert', controller.insert);
router.get('/search/:key', controller.search);
router.delete('/delete/:key', controller.remove);
router.get('/range', controller.rangeQuery);
router.get('/state', controller.state);
router.post('/config', controller.config);
router.get('/memory', controller.memory);
router.post('/benchmark', controller.benchmark);

module.exports = router;
