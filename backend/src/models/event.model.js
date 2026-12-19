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
    city:{
        type:String,
        required:true,
        trim:true,
        lowercase:true
    },
    language:{
        type:String,
        required:true,
        trim:true,
        lowercase:true
    },
    genre:{
        type:String,
        required:true,
        trim:true,
        lowercase:true
    },
    durationMinutes:{
        type:Number,
        min:1,
        default:120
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

eventSchema.index({city:1,language:1,genre:1,date:1})

const eventModel=mongoose.model('Event',eventSchema)

module.exports=eventModel;
