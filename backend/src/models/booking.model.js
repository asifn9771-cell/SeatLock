const mongoose=require('mongoose');

const bookingSchema=new mongoose.Schema({
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        required:true
    },
    event:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Event',
        required:true
    },
    seats:{
        type:[{
            type:mongoose.Schema.Types.ObjectId,
            ref:'Seat'
        }],
        validate:{
            validator:(value)=>value.length>0,
            message:'At least one seat is required'
        }
    },
    totalPrice:{
        type:Number,
        required:true,
        min:0
    },
    status:{
        type:String,
        enum:['confirmed','cancelled'],
        default:'confirmed'
    }
},{timestamps:true})

const bookingModel=mongoose.model('Booking',bookingSchema)

module.exports=bookingModel;
