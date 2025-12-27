
'use client';

import { useState, useMemo } from 'react';
import { Calendar, dateFnsLocalizer, View, Views } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const locales = {
    'en-US': enUS,
};

const localizer = dateFnsLocalizer({
    format,
    parse,
    startOfWeek,
    getDay,
    locales,
});

interface CalendarEvent {
    id: string;
    title: string;
    start: Date;
    end: Date;
    type: 'live_class' | 'assessment' | 'holiday';
    details: any;
}

import Modal from '@/components/Modal';
import { format as formatDate } from 'date-fns';


interface ToolbarProps {
    date: Date;
    view: View;
    onView: (view: View) => void;
    onNavigate: (action: 'PREV' | 'NEXT' | 'TODAY') => void;
    label: string;
}

const CustomToolbar = ({ date, view, onView, onNavigate, label }: ToolbarProps) => {
    return (
        <div className="flex flex-col md:flex-row items-center justify-between mb-4 gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
            <div className="flex gap-2">
                <button
                    onClick={() => onNavigate('TODAY')}
                    className="px-4 py-2 bg-indigo-100 text-indigo-700 hover:bg-indigo-200 rounded-lg font-semibold transition-colors"
                >
                    Today
                </button>
                <div className="flex bg-gray-100 rounded-lg p-1">
                    <button
                        onClick={() => onNavigate('PREV')}
                        className="p-2 hover:bg-white rounded-md text-gray-600 transition-all shadow-sm hover:shadow"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                    </button>
                    <button
                        onClick={() => onNavigate('NEXT')}
                        className="p-2 hover:bg-white rounded-md text-gray-600 transition-all shadow-sm hover:shadow"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                    </button>
                </div>
            </div>

            <h2 className="text-xl font-bold text-gray-800 tracking-tight">{label}</h2>

            <div className="flex gap-2 bg-gray-50 p-1 rounded-xl">
                {[
                    { label: 'Month', value: Views.MONTH, color: 'bg-blue-500 hover:bg-blue-600 text-white' },
                    { label: 'Week', value: Views.WEEK, color: 'bg-emerald-500 hover:bg-emerald-600 text-white' },
                    { label: 'Day', value: Views.DAY, color: 'bg-amber-500 hover:bg-amber-600 text-white' },
                    { label: 'Agenda', value: Views.AGENDA, color: 'bg-purple-500 hover:bg-purple-600 text-white' },
                ].map((item) => (
                    <button
                        key={item.value}
                        onClick={() => onView(item.value)}
                        className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${view === item.value
                            ? `${item.color} shadow-md transform scale-105`
                            : 'text-gray-500 hover:bg-gray-200 hover:text-gray-700'
                            }`}
                    >
                        {item.label}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default function StudentCalendarPage() {
    const [view, setView] = useState<View>(Views.MONTH);
    const [date, setDate] = useState(new Date());
    const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
    const [filterType, setFilterType] = useState<'all' | 'live_class' | 'assessment' | 'holiday'>('all');

    const { data: events, isLoading } = useQuery<CalendarEvent[]>({
        queryKey: ['student-calendar-events'],
        queryFn: async () => {
            const response = await api.get('/calendar/student');
            // Convert string dates to Date objects
            return response.data.events.map((event: any) => ({
                ...event,
                start: new Date(event.start),
                end: new Date(event.end),
            }));
        },
    });

    const filteredEvents = useMemo(() => {
        return events?.filter(event => {
            if (filterType === 'all') return true;
            return event.type === filterType;
        });
    }, [events, filterType]);

    // vibrant palette for classes
    const colors = [
        '#2563eb', // Blue 600
        '#059669', // Emerald 600
        '#d97706', // Amber 600
        '#7c3aed', // Violet 600
        '#db2777', // Pink 600
        '#ea580c', // Orange 600
        '#0891b2', // Cyan 600
        '#4f46e5', // Indigo 600
        '#be123c', // Rose 700
        '#15803d', // Green 700
    ];

    const getEventColor = (id: string) => {
        let hash = 0;
        for (let i = 0; i < id.length; i++) {
            hash = id.charCodeAt(i) + ((hash << 5) - hash);
        }
        const index = Math.abs(hash % colors.length);
        return colors[index];
    };

    const eventStyleGetter = (event: CalendarEvent) => {
        let backgroundColor;

        switch (event.type) {
            case 'live_class':
                backgroundColor = '#4f46e5'; // Indigo 600
                break;
            case 'assessment':
                backgroundColor = '#be123c'; // Rose 700
                break;
            case 'holiday':
                backgroundColor = '#14b8a6'; // Teal 500
                break;
            default:
                backgroundColor = '#6b7280'; // Gray 500
        }

        return {
            style: {
                backgroundColor,
                borderRadius: '4px', // Slightly rounded for modern look
                opacity: 1,
                color: 'white',
                border: '0px',
                display: 'block',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                fontWeight: '500',
                padding: '2px 6px',
                height: '100%',
                overflow: 'hidden'
            }
        };
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Academic Calendar</h1>
                    <p className="text-gray-500">View your classes and assessment deadlines</p>
                </div>
            </div>

            {/* Filters Container */}
            <div className="bg-gradient-to-br from-white to-gray-50 rounded-xl shadow-sm border border-gray-200 p-5">
                <div className="flex flex-col md:flex-row md:items-end gap-4">
                    <div className="flex-grow md:max-w-xs">
                        <label htmlFor="event-filter" className="block text-sm font-medium text-gray-700 mb-1">Filter by Type</label>
                        <div className="relative">
                            <select
                                id="event-filter"
                                value={filterType}
                                onChange={(e) => setFilterType(e.target.value as any)}
                                className="w-full pl-3 pr-10 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none appearance-none cursor-pointer"
                            >
                                <option value="all">All Events</option>
                                <option value="live_class">Live Classes</option>
                                <option value="assessment">Assessments</option>
                                <option value="holiday">Holidays</option>
                            </select>
                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    {filterType !== 'all' && (
                        <button
                            onClick={() => setFilterType('all')}
                            className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-indigo-600 hover:text-white hover:bg-indigo-600 border-2 border-indigo-600 rounded-xl transition-all h-[50px]"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            Clear Filter
                        </button>
                    )}
                </div>

                {/* Active Filters Display */}
                {filterType !== 'all' && (
                    <div className="mt-4 flex items-center pt-4 border-t border-gray-200">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></div>
                            <p className="text-sm font-medium text-gray-700">
                                Showing <span className="font-bold text-indigo-600">
                                    {filterType === 'live_class' ? 'Live Classes' : filterType === 'assessment' ? 'Assessments' : 'Holidays'}
                                </span>
                            </p>
                        </div>
                    </div>
                )}
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-[800px]">
                {isLoading ? (
                    <div className="h-full flex items-center justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                    </div>
                ) : (
                    <Calendar
                        localizer={localizer}
                        events={filteredEvents || []}
                        startAccessor="start"
                        endAccessor="end"
                        style={{ height: '100%' }}
                        view={view}
                        onView={setView}
                        date={date}
                        onNavigate={setDate}
                        eventPropGetter={eventStyleGetter}
                        views={['month', 'week', 'day', 'agenda']}
                        onSelectEvent={(event) => setSelectedEvent(event)}
                        components={{
                            toolbar: CustomToolbar
                        }}
                    />
                )}
            </div>

            {/* Legend */}
            <div className="flex gap-4 items-center text-sm">
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-indigo-600"></div>
                    <span>Live Classes</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-rose-700"></div>
                    <span>Assessments</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-teal-500"></div>
                    <span>Holidays</span>
                </div>
            </div>

            {/* Event Details Modal */}
            <Modal
                isOpen={!!selectedEvent}
                onClose={() => setSelectedEvent(null)}
                title={selectedEvent?.title || 'Event Details'}
            >
                {selectedEvent && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${selectedEvent.type === 'live_class'
                                ? 'bg-indigo-100 text-indigo-700'
                                : selectedEvent.type === 'assessment'
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-teal-100 text-teal-700'
                                }`}>
                                {selectedEvent.type === 'live_class' ? 'Live Class' : selectedEvent.type === 'assessment' ? 'Assessment' : 'Holiday'}
                            </span>
                            <span className="text-sm text-gray-500">
                                {formatDate(selectedEvent.start, 'PPP p')}
                            </span>
                        </div>

                        <div className="space-y-3">
                            {selectedEvent.type === 'holiday' ? (
                                <div>
                                    <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Description</h4>
                                    <p className="text-gray-900">{selectedEvent.details?.description || 'No description provided'}</p>
                                </div>
                            ) : (
                                <>
                                    <div>
                                        <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Course</h4>
                                        <p className="text-gray-900 font-medium">{selectedEvent.details.className}</p>
                                    </div>

                                    <div>
                                        <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Teacher</h4>
                                        <p className="text-gray-900">{selectedEvent.details.teacher}</p>
                                    </div>
                                </>
                            )}

                            {selectedEvent.type === 'live_class' && (
                                <div className="pt-2">
                                    <a
                                        href={`/teacher/live-classes/${selectedEvent.details.link}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center justify-center w-full px-4 py-2.5 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200"
                                    >
                                        Join Live Class
                                    </a>
                                </div>
                            )}

                            {selectedEvent.type === 'assessment' && (
                                <div>
                                    <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Status</h4>
                                    <p className="capitalize text-gray-900">{selectedEvent.details.status}</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
