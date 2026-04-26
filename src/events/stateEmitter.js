const EventEmitter = require('events');
class StateEmitter extends EventEmitter {}
module.exports = new StateEmitter();
