const express=require('express');
const {authUser}=require('../middleware/auth.middleware');
const {holdSeats,releaseSeats}=require('../controllers/hold.controller');

const router=express.Router();

router.post('/:eventId',authUser,holdSeats);
router.delete('/:eventId',authUser,releaseSeats);

module.exports=router;
