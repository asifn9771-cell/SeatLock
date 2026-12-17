const mongoose=require('mongoose');

const eventSchema=new mongoose.Schema({
    name:{
        type:String,
        required:true,
        trim:true
    },
    date:{
        type:Date,
        required:true
    },
    venue:{
        type:String,
        required:true,
        trim:true
    },
    price:{
        type:Number,
        required:true,
        min:0
    },
    createdBy:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        required:true
    }
},{timestamps:true})

const eventModel=mongoose.model('Event',eventSchema)

module.exports=eventModel;
