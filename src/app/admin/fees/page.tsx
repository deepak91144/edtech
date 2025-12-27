'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { Loader2 } from 'lucide-react';
import api from '@/lib/api';

export default function FeesRedirect() {
    const router = useRouter();
    const { user } = useAuthStore();

    useEffect(() => {
        const redirect = async () => {
            if (user?.role === 'org_admin') {
                // If org_admin, we can try to find their org ID.
                // Assuming fetching /auth/me or referencing user store has info
                // If not, we fetch it.
                try {
                    const res = await api.get('/auth/me');
                    const user = res.data.user;
                    let orgId = user.organizationId;
                    // API returns 'organization' which might be the populated object or ID
                    if (user.organization) {
                        orgId = typeof user.organization === 'object' ? user.organization._id : user.organization;
                    }
                    if (orgId) {
                        router.push(`/admin/organizations/${orgId}/fees`);
                    } else {
                        // Fallback or error
                        console.error("Organization ID not found for user");
                        router.push('/admin/dashboard');
                    }
                } catch (e) {
                    console.error("Error fetching user details", e);
                    router.push('/admin/dashboard');
                }
            } else {
                // For super admin, maybe go to a list of orgs or dashboard
                router.push('/admin/organizations');
            }
        };

        if (user) {
            redirect();
        }
    }, [user, router]);

    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
}
