const express=require('express');
const {authAdmin}=require('../middleware/auth.middleware');
const {createEvent,listEvents,getEvent}=require('../controllers/event.controller');
const {getSeatStatus}=require('../controllers/hold.controller');

const router=express.Router();

router.get('/',listEvents);
router.get('/:eventId',getEvent);
router.get('/:eventId/seats',getSeatStatus);
router.post('/',authAdmin,createEvent);

module.exports=router;
