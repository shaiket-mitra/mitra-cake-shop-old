// app/api/dashboard/seller/update-singleCake/[cakeId]/route.ts

import connectDb from "@/lib/connectDb";
import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

export async function PUT(request: NextRequest, { params }: any) {
  try {
    const cakeId = params.cakeId;

    if (!ObjectId.isValid(cakeId)) {
      return NextResponse.json(
        { message: "Invalid cake ID", success: false },
        { status: 400 }
      );
    }

    const cakeData = await request.json();

    // Validate required fields
    if (!cakeData.name || !cakeData.category || !cakeData.price || !cakeData.quantity) {
      return NextResponse.json(
        { message: "Missing required fields", success: false },
        { status: 400 }
      );
    }

    const { cakesCollection } = await connectDb();
    const filter = { _id: new ObjectId(cakeId) };

    // Check if cake exists
    const existingCake = await cakesCollection.findOne(filter);
    if (!existingCake) {
      return NextResponse.json(
        { message: "Cake not found", success: false },
        { status: 404 }
      );
    }

    // Build update fields
    const updateFields: any = {
      name: cakeData.name,
      category: cakeData.category,
      description: cakeData.description || existingCake.description,
      price: Number(cakeData.price),
      quantity: Number(cakeData.quantity),
      image: cakeData.image || existingCake.image,
      updatedAt: new Date()
    };

    // Conditionally add discountPrice if provided
    if (cakeData.discountPrice) {
      updateFields["discount.discountPrice"] = Number(cakeData.discountPrice);
    }

    const updateDoc = { $set: updateFields };

    const result = await cakesCollection.updateOne(filter, updateDoc);

    if (result.modifiedCount === 0) {
      return NextResponse.json(
        { message: "No changes made to the cake", success: true },
        { status: 200 }
      );
    }

    const updatedCake = await cakesCollection.findOne(filter);

    return NextResponse.json({
      message: "Cake updated successfully",
      success: true,
      data: updatedCake
    });

  } catch (error: any) {
    console.error("Update error:", error);
    return NextResponse.json(
      { message: "Failed to update cake", error: error.message, success: false },
      { status: 500 }
    );
  }
}
