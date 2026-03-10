import { NextResponse } from 'next/server';
import { addAppointment } from '@/lib/db';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { name, phone, symptomSummary, time } = body;

        if (!name || !phone || !symptomSummary || !time) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const appointment = addAppointment({
            name,
            phone,
            symptoms: symptomSummary,
            time,
        });

        return NextResponse.json({ success: true, appointment });
    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Appointment booking failed' }, { status: 500 });
    }
}
