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
                // Determine user role based on path or auth store if needed, 
                // but for now, simple router.back() or explicit redirect is safest.
                // Since this route is shared, we might want to check history or just go back.
                // However, ConferenceRoom's onLeave usually implies "done with meeting".
                // Let's try to be smart: if referrer was teacher portal, go there, else student?
                // Actually, router.back() is often the expected behavior after closing a modal/full page.
                router.back();
            }}
        />
    );
};

export default function LiveClassExhaustivePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);

    return (
        <div className="flex flex-col h-screen bg-black overflow-hidden">
            <RoomWrapper roomId={id} />
        </div>
    );
}
