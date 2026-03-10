import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data/appointments.json');

// Ensure data directory exists
if (!fs.existsSync(path.join(process.cwd(), 'data'))) {
    fs.mkdirSync(path.join(process.cwd(), 'data'));
}

// Ensure file exists
if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify([]));
}

export type Appointment = {
    id: string;
    name: string;
    phone: string;
    symptoms: string;
    time: string;
    createdAt: string;
    status: 'booked' | 'completed' | 'canceled';
};

export const getAppointments = (): Appointment[] => {
    const data = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(data);
};

export const addAppointment = (appointment: Omit<Appointment, 'id' | 'createdAt' | 'status'>) => {
    const appointments = getAppointments();
    const newAppointment: Appointment = {
        ...appointment,
        id: Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        status: 'booked',
    };
    appointments.push(newAppointment);
    fs.writeFileSync(DB_PATH, JSON.stringify(appointments, null, 2));
    return newAppointment;
};
