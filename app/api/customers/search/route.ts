import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Customer from '@/lib/models/Customer';

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const searchParams = request.nextUrl.searchParams;
    const name = searchParams.get('name');

    if (!name) {
      return NextResponse.json(
        { success: false, error: 'Name parameter is required' },
        { status: 400 }
      );
    }

    const customer = await Customer.findOne({
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
    }).lean();

    if (!customer) {
      return NextResponse.json({
        success: true,
        data: null,
        message: `No customer found with name ${name}`,
      });
    }

    return NextResponse.json({
      success: true,
      data: customer,
      message: `${customer.name} owes ৳${customer.totalDue}`,
    });
  } catch (error) {
    console.error('Error searching customer:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to search customer' },
      { status: 500 }
    );
  }
}
