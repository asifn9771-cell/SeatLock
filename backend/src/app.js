const express=require('express');
const cookieParser=require('cookie-parser');
const authRoutes=require('./routes/auth.routes');
const eventRoutes=require('./routes/event.routes');
const holdRoutes=require('./routes/hold.routes');

const app=express();

app.use(express.json());
app.use(cookieParser());
app.use('/api/auth',authRoutes);
app.use('/api/events',eventRoutes);
app.use('/api/holds',holdRoutes);

app.use((err,req,res,next)=>{
    console.error(err);
    if(err.name==='CastError') return res.status(400).json({message:'Invalid id'});
    res.status(err.statusCode || 500).json({message:err.statusCode ? err.message : 'Something went wrong'});
});

module.exports=app;
