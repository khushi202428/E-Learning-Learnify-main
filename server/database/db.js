import mongoose from 'mongoose';
const connectDB = async () =>{
    try{
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 5000,
            family: 4,
        });
        console.log("MongoDB conneected");
        return true;
    }catch(error){
        console.log("error aaya h ");
        console.log("error",error);
        return false;
    }
}
export default connectDB;
