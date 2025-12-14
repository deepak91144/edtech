"use client";

import Image from "next/image";
import { GraduationCap, Globe, Users, Laptop } from "lucide-react";
import { useRouter } from "next/navigation";


export default function LandingPage() {
    const router = useRouter();

    const handleGetStarted = () => {
        router.push('/register')
    }
    return (
        <main className="h-screen w-screen overflow-hidden bg-black text-white">
            <section className="relative h-screen grid grid-rows-[auto_1fr_auto]">
                {/* Background */}
                <Image
                    src="/assests/imags/wallpaper.jpg"
                    alt="Education background"
                    fill
                    priority
                    className="object-cover"
                />
                <div className="absolute inset-0 bg-black/70" />

                {/* Header */}
                <header className="relative z-10 px-6 py-4 flex justify-between items-center">
                    <span className="text-xl font-bold tracking-wide">EduLaunch</span>
                    <button className="hidden sm:block border border-white px-5 py-2 rounded-xl hover:bg-white hover:text-black transition">
                        Book Demo
                    </button>
                </header>

                {/* Main Content */}
                <div className="relative z-10 flex flex-col justify-center items-center text-center px-6">
                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight max-w-4xl animate-fade-up">
                        Turn Your Offline Institution
                        <span className="text-red-500"> Into a Global Online Campus</span>
                    </h1>

                    <p className="mt-6 text-base sm:text-lg text-gray-200 max-w-2xl">
                        Launch a fully branded online education platform for your school or
                        college in minutes — without technical complexity.
                    </p>

                    {/* Feature Cards */}
                    <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-8 max-w-5xl w-full">
                        {features.map((feature) => (
                            <div
                                key={feature.title}
                                className="group bg-zinc-900/80 backdrop-blur border border-zinc-700 rounded-2xl p-6 flex flex-col items-center text-center transition-all duration-300 hover:-translate-y-2 hover:scale-105 hover:border-red-500 hover:bg-zinc-900"
                            >
                                <feature.icon className="w-10 h-10 text-red-500 mb-4 transition-transform duration-300 group-hover:scale-110" />
                                <h3 className="text-base font-semibold tracking-wide">
                                    {feature.title}
                                </h3>
                            </div>
                        ))}
                    </div>

                    {/* CTA */}
                    <div className="mt-10 flex flex-col sm:flex-row gap-4">
                        <button onClick={handleGetStarted} className="bg-red-600 hover:bg-red-700 px-8 py-4 rounded-2xl font-semibold transition hover:scale-105">
                            Get Started Free
                        </button>
                        <button onClick={handleGetStarted} className="border border-white px-8 py-4 rounded-2xl font-semibold hover:bg-white hover:text-black transition">
                            Register Institution
                        </button>
                    </div>
                </div>

                {/* Footer */}
                <footer className="relative z-10 text-center text-xs text-gray-400 py-4">
                    © {new Date().getFullYear()} EduLaunch
                </footer>
            </section>
        </main>
    );
}

const features = [
    { title: "Branding", icon: GraduationCap },
    { title: "Global Reach", icon: Globe },
    { title: "Management", icon: Users },
    { title: "Live Classes", icon: Laptop },
];

