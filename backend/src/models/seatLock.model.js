const mongoose=require('mongoose');

const seatLockSchema=new mongoose.Schema({
    event:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Event',
        required:true
    },
    seat:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Seat',
        required:true
    },
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        required:true
    },
    status:{
        type:String,
        enum:['held','booked'],
        default:'held'
    },
    expiresAt:{
        type:Date,
        default:null
    }
},{timestamps:true});

seatLockSchema.index({event:1,seat:1},{unique:true});
seatLockSchema.index({expiresAt:1},{expireAfterSeconds:0});

module.exports=mongoose.model('SeatLock',seatLockSchema);
