const mongoose=require('mongoose');
const Event=require('../models/event.model');
const Seat=require('../models/seat.model');
const SeatLock=require('../models/seatLock.model');

const HOLD_MINUTES=5;
const MAX_SEATS_PER_BOOKING=8;

function emit(io,eventId,eventName,payload){
    if(io) io.to(`event:${eventId}`).emit(eventName,payload);
}

function removeExpired(eventId,session){
    return SeatLock.deleteMany(
        {event:eventId,status:'held',expiresAt:{$lte:new Date()}},
        session ? {session} : undefined,
    );
}

async function getSeatStatus(req,res,next){

    try{

        const {eventId}=req.params;

        await removeExpired(eventId);

        const [event,seats,locks]=await Promise.all([
            Event.exists({_id:eventId}),
            Seat.find({event:eventId})
                .sort({seatNumber:1})
                .select('seatNumber seatType price'),
            SeatLock.find({event:eventId}).select('seat status expiresAt'),
        ]);

        if(!event) return res.status(404).json({message:'Event not found'});

        const lockBySeat=new Map(locks.map((lock)=>[String(lock.seat),lock]));

        return res.json({
            seats:seats.map((seat)=>{

                const lock=lockBySeat.get(String(seat._id));

                return {
                    ...seat.toObject(),
                    status:lock ? lock.status : 'available',
                    expiresAt:lock?.expiresAt || null,
                };
            }),
        });

    }catch(error){
        return next(error);
    }
}

async function holdSeats(req,res,next){

    const session=await mongoose.startSession();

    try{

        const {eventId}=req.params;
        const requestedSeatIds=[...new Set((req.body.seatIds || []).map(String))];

        if(!requestedSeatIds.length || requestedSeatIds.length>MAX_SEATS_PER_BOOKING){
            return res.status(400).json({
                message:`Select between 1 and ${MAX_SEATS_PER_BOOKING} seats`,
            });
        }

        const expiresAt=new Date(Date.now() + HOLD_MINUTES * 60 * 1000);
        let heldSeats=[];

        await session.withTransaction(async()=>{

            const event=await Event.exists({_id:eventId}).session(session);

            if(!event) throw Object.assign(new Error('Event not found'),{statusCode:404});

            await removeExpired(eventId,session);

            const seats=await Seat.find({
                _id:{$in:requestedSeatIds},
                event:eventId,
            }).session(session);

            if(seats.length!==requestedSeatIds.length){
                throw Object.assign(new Error('One or more seats do not belong to this event'),{
                    statusCode:400,
                });
            }

            const seatIsUnavailable=await SeatLock.exists({
                event:eventId,
                seat:{$in:requestedSeatIds},
            }).session(session);

            if(seatIsUnavailable){
                throw Object.assign(new Error('One or more selected seats are no longer available'),{
                    statusCode:409,
                });
            }

            await SeatLock.insertMany(
                seats.map((seat)=>({
                    event:eventId,
                    seat:seat._id,
                    user:req.user.id,
                    status:'held',
                    expiresAt,
                })),
                {session},
            );

            heldSeats=seats.map((seat)=>({
                id:seat._id,
                seatNumber:seat.seatNumber,
                seatType:seat.seatType,
                price:seat.price,
            }));
        });

        emit(req.app.get('io'),eventId,'seats:held',{
            seatIds:heldSeats.map((seat)=>String(seat.id)),
            expiresAt,
        });

        return res.status(201).json({
            message:'Seats held for five minutes',
            holdExpiresAt:expiresAt,
            seats:heldSeats,
        });

    }catch(error){

        if(error.code===11000){
            return res.status(409).json({
                message:'One or more selected seats are no longer available',
            });
        }

        return next(error);

    }finally{
        await session.endSession();
    }
}

async function releaseSeats(req,res,next){

    try{

        const {eventId}=req.params;
        const seatIds=Array.isArray(req.body.seatIds) ? req.body.seatIds : [];
        const filter={event:eventId,user:req.user.id,status:'held'};

        if(seatIds.length) filter.seat={$in:seatIds};

        const locks=await SeatLock.find(filter).select('seat');

        await SeatLock.deleteMany({_id:{$in:locks.map((lock)=>lock._id)}});

        const releasedSeatIds=locks.map((lock)=>String(lock.seat));

        if(releasedSeatIds.length){
            emit(req.app.get('io'),eventId,'seats:released',{seatIds:releasedSeatIds});
        }

        return res.json({message:'Held seats released',seatIds:releasedSeatIds});

    }catch(error){
        return next(error);
    }
}

async function cleanupExpiredHolds(io){

    const expiredLocks=await SeatLock.find({
        status:'held',
        expiresAt:{$lte:new Date()},
    }).select('event seat');

    if(!expiredLocks.length) return;

    await SeatLock.deleteMany({_id:{$in:expiredLocks.map((lock)=>lock._id)}});

    const seatIdsByEvent=new Map();

    for(const lock of expiredLocks){

        const eventId=String(lock.event);

        seatIdsByEvent.set(eventId,[...(seatIdsByEvent.get(eventId) || []),String(lock.seat)]);
    }

    for(const [eventId,seatIds] of seatIdsByEvent){
        emit(io,eventId,'seats:released',{seatIds});
    }
}

module.exports={getSeatStatus,holdSeats,releaseSeats,cleanupExpiredHolds};
