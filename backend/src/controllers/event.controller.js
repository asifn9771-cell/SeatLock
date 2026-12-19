const Event=require('../models/event.model');
const Seat=require('../models/seat.model');

const seatTypes=new Set(['standard','premium','recliner']);

function normaliseSeatLayout(seatLayout,basePrice){

    if(!Array.isArray(seatLayout) || !seatLayout.length){
        throw new Error('seatLayout must contain at least one seat');
    }

    const seenSeatNumbers=new Set();

    return seatLayout.map((seat)=>{

        const seatNumber=String(seat.seatNumber || '').trim().toUpperCase();
        const seatType=seat.seatType || 'standard';
        const price=seat.price ?? basePrice;

        if(
            !seatNumber ||
            seenSeatNumbers.has(seatNumber) ||
            !seatTypes.has(seatType) ||
            !Number.isFinite(Number(price)) ||
            Number(price)<0
        ){
            throw new Error('Each seat needs a unique number, valid type, and non-negative price');
        }

        seenSeatNumbers.add(seatNumber);

        return {seatNumber,seatType,price:Number(price)};
    });
}

async function createEvent(req,res,next){

    try{

        const {name,date,venue,city,language,genre,durationMinutes=120,price,seatLayout}=req.body;

        if(!name || !date || !venue || !city || !language || !genre || !Number.isFinite(Number(price))){
            return res.status(400).json({
                message:'name, date, venue, city, language, genre and price are required',
            });
        }

        const seats=normaliseSeatLayout(seatLayout,Number(price));

        const event=await Event.create({
            name,
            date,
            venue,
            city,
            language,
            genre,
            durationMinutes,
            price:Number(price),
            createdBy:req.user.id,
        });

        await Seat.insertMany(seats.map((seat)=>({...seat,event:event._id})));

        return res.status(201).json({
            message:'Event created',
            event,
            seatsCreated:seats.length
        });

    }catch(error){
        return next(error);
    }
}

async function listEvents(req,res,next){

    try{

        const filter={};

        for(const field of ['city','language','genre']){
            if(req.query[field]) filter[field]=String(req.query[field]).trim().toLowerCase();
        }

        if(req.query.search) filter.name={$regex:String(req.query.search).trim(),$options:'i'};

        if(req.query.date){

            const start=new Date(`${req.query.date}T00:00:00.000Z`);
            const end=new Date(start);

            end.setUTCDate(end.getUTCDate() + 1);

            if(Number.isNaN(start.getTime())){
                return res.status(400).json({message:'date must be YYYY-MM-DD'});
            }

            filter.date={$gte:start,$lt:end};
        }

        const events=await Event.find(filter).sort({date:1}).select('-createdBy');

        return res.json({events});

    }catch(error){
        return next(error);
    }
}

async function getEvent(req,res,next){

    try{

        const event=await Event.findById(req.params.eventId).select('-createdBy');

        if(!event) return res.status(404).json({message:'Event not found'});

        const seats=await Seat.find({event:event._id})
            .sort({seatNumber:1})
            .select('seatNumber seatType price');

        return res.json({event,seats});

    }catch(error){
        return next(error);
    }
}

module.exports={createEvent,listEvents,getEvent};
