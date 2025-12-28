'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';
import ConferenceRoom from '@/components/live/ConferenceRoom';

// Room Wrapper to handle leave action
const RoomWrapper = ({ roomId }: { roomId: string }) => {
    const router = useRouter();

    return (
        <ConferenceRoom
            roomId={roomId}
            onLeave={() => {
                // Return to student class list after leaving
                router.push('/student/live-classes');
            }}
        />
    );
};

export default function StudentLiveClassPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);

    return (
        <div className="flex flex-col h-screen bg-black overflow-hidden fixed inset-0 z-[9999]">
            <RoomWrapper roomId={id} />
        </div>
    );
}
