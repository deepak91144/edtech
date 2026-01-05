'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell
} from 'recharts';

interface Student {
    _id: string;
    name: string;
    email: string;
    classes: string[]; // Names of classes they are in
}

interface ClassData {
    _id: string;
    name: string;
    studentIds: any[];
}

export default function MyStudentsPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedClass, setSelectedClass] = useState('all');

    // Fetch classes to get students
    const { data: classesData, isLoading: classesLoading } = useQuery({
        queryKey: ['teacher-classes'],
        queryFn: async () => {
            const response = await api.get('/classes/my-classes');
            return response.data.classes;
        }
    });

    // Fetch assessments to show some stats
    const { data: assessmentsData, isLoading: assessmentsLoading } = useQuery({
        queryKey: ['teacher-assessments'],
        queryFn: async () => {
            const response = await api.get('/assessments/teacher/my-assessments');
            return response.data.assessments;
        }
    });

    // Fetch attendance stats
    const { data: attendanceStats, isLoading: attendanceLoading } = useQuery({
        queryKey: ['teacher-attendance-stats', selectedClass],
        queryFn: async () => {
            const params = selectedClass !== 'all' ? { classId: selectedClass } : {};
            const response = await api.get('/attendance/teacher/stats', { params });
            return response.data.stats;
        }
    });

    // Process data for students list
    const students = useMemo(() => {
        if (!classesData) return [];

        const studentMap = new Map<string, Student>();

        // If filtering by class, we only want students from that class
        const filteredClasses = selectedClass === 'all'
            ? classesData
            : classesData.filter((c: ClassData) => c._id === selectedClass);

        filteredClasses.forEach((cls: ClassData) => {
            if (cls.studentIds && Array.isArray(cls.studentIds)) {
                cls.studentIds.forEach((student: any) => {
                    // student might be an ID or object depending on population
                    // The API populates it, so it should be an object with _id, name, email
                    if (typeof student === 'object' && student._id) {
                        const existing = studentMap.get(student._id);
                        if (existing) {
                            if (!existing.classes.includes(cls.name)) {
                                existing.classes.push(cls.name);
                            }
                        } else {
                            studentMap.set(student._id, {
                                _id: student._id,
                                name: student.name,
                                email: student.email,
                                classes: [cls.name]
                            });
                        }
                    }
                });
            }
        });

        return Array.from(studentMap.values());
    }, [classesData, selectedClass]);

    const filteredStudents = students.filter(student =>
        student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        student.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Chart Data 1: Students per Class
    const studentsPerClassData = useMemo(() => {
        if (!classesData) return [];
        const data = selectedClass === 'all'
            ? classesData
            : classesData.filter((c: ClassData) => c._id === selectedClass);

        return data.map((cls: ClassData) => ({
            name: cls.name,
            students: cls.studentIds?.length || 0
        }));
    }, [classesData, selectedClass]);

    // Chart Data 2: Attendance Overview
    const attendanceChartData = useMemo(() => {
        if (!attendanceStats) return [];
        return [
            { name: 'Present', value: attendanceStats.present, color: '#10b981' },
            { name: 'Absent', value: attendanceStats.absent, color: '#ef4444' }
        ].filter(d => d.value > 0);
    }, [attendanceStats]);

    // Chart Data 3: Assessment Status Distribution
    const assessmentStatusData = useMemo(() => {
        if (!assessmentsData) return [];

        let filteredAssessments = assessmentsData;
        if (selectedClass !== 'all') {
            filteredAssessments = assessmentsData.filter((a: any) =>
                a.classId && a.classId._id === selectedClass
            );
        }

        const statusCount = { draft: 0, published: 0, scheduled: 0 };
        filteredAssessments.forEach((assessment: any) => {
            if (assessment.status === 'draft') statusCount.draft++;
            else if (assessment.status === 'published') statusCount.published++;
            else statusCount.scheduled++;
        });

        return [
            { name: 'Draft', value: statusCount.draft, color: '#9ca3af' },
            { name: 'Published', value: statusCount.published, color: '#6366f1' },
        ].filter(d => d.value > 0);
    }, [assessmentsData, selectedClass]);

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

    if (classesLoading || assessmentsLoading || attendanceLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <header className="mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">My Students</h1>
                    <p className="text-gray-500 mt-2">Manage and view performance of your students</p>
                </div>
            </header>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex justify-start mb-6">
                    {/* Class Filter */}
                    <div className="w-full md:w-64">
                        <select
                            value={selectedClass}
                            onChange={(e) => setSelectedClass(e.target.value)}
                            className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-gray-700 font-medium cursor-pointer"
                        >
                            <option value="all">All Classes</option>
                            {classesData?.map((cls: ClassData) => (
                                <option key={cls._id} value={cls._id}>
                                    {cls.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left Column: Charts */}
                    <div className="space-y-8">
                        {/* Chart 1: Students per Class */}
                        <div className="p-6 rounded-2xl border border-gray-100 bg-gray-50/50">
                            <h3 className="text-lg font-bold text-gray-900 mb-6">Students Distribution</h3>
                            <div className="h-[250px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={studentsPerClassData}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                                        <XAxis
                                            dataKey="name"
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: '#6b7280', fontSize: 12 }}
                                            dy={10}
                                        />
                                        <YAxis
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: '#6b7280', fontSize: 12 }}
                                        />
                                        <Tooltip
                                            cursor={{ fill: '#f9fafb' }}
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        />
                                        <Bar
                                            dataKey="students"
                                            name="Students"
                                            fill="#6366f1"
                                            radius={[8, 8, 0, 0]}
                                            barSize={40}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Chart 2: Attendance Overview */}
                        <div className="p-6 rounded-2xl border border-gray-100 bg-gray-50/50">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-lg font-bold text-gray-900">Attendance Overview</h3>
                                {attendanceStats && (
                                    <span className="text-sm font-medium text-gray-500">
                                        {selectedClass === 'all' ? 'Overall' : 'Class Average'}: <span className="text-green-600">{attendanceStats.attendancePercentage}%</span>
                                    </span>
                                )}
                            </div>
                            <div className="h-[250px] w-full">
                                {attendanceChartData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={attendanceChartData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={60}
                                                outerRadius={90}
                                                paddingAngle={5}
                                                dataKey="value"
                                            >
                                                {attendanceChartData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                            <Legend verticalAlign="bottom" height={36} iconType="circle" />
                                        </PieChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                                        No attendance data available
                                    </div>
                                )}
                            </div>
                            <p className="text-sm text-center text-gray-500 mt-4">
                                Present vs Absent Distribution
                            </p>
                        </div>

                        {/* Chart 3: Assessment Status */}
                        <div className="p-6 rounded-2xl border border-gray-100 bg-gray-50/50">
                            <h3 className="text-lg font-bold text-gray-900 mb-6">Assessment Overview</h3>
                            <div className="h-[250px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={assessmentStatusData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={100}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {assessmentStatusData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                        <Legend verticalAlign="bottom" height={36} iconType="circle" />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <p className="text-sm text-center text-gray-500 mt-4">
                                Assessment Status Distribution
                            </p>
                        </div>
                    </div>

                    {/* Right Column: Student List */}
                    <div className="bg-gray-50/50 rounded-2xl border border-gray-100 flex flex-col h-full">
                        <div className="p-6 border-b border-gray-200">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-bold text-gray-900">Student List</h3>
                                <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-3 py-1 rounded-full">
                                    {students.length} Total
                                </span>
                            </div>
                            <div className="flex flex-col md:flex-row gap-4">
                                <div className="relative flex-1">
                                    <input
                                        type="text"
                                        placeholder="Search by name or email..."
                                        className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all placeholder-gray-400"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                    <svg className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </div>
                                <div className="w-full md:w-48">
                                    <select
                                        value={selectedClass}
                                        onChange={(e) => setSelectedClass(e.target.value)}
                                        className="w-full px-4 py-2 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-gray-700 text-sm font-medium cursor-pointer"
                                    >
                                        <option value="all">All Classes</option>
                                        {classesData?.map((cls: ClassData) => (
                                            <option key={cls._id} value={cls._id}>
                                                {cls.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="overflow-y-auto flex-1 p-2">
                            {filteredStudents.length > 0 ? (
                                <table className="w-full">
                                    <thead className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider sticky top-0 bg-transparent">
                                        <tr>
                                            <th className="px-4 py-3 rounded-l-lg">Student</th>
                                            <th className="px-4 py-3">Enrolled Classes</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {filteredStudents.map((student) => (
                                            <tr key={student._id} className="hover:bg-white transition-colors">
                                                <td className="px-4 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 flex items-center justify-center text-indigo-600 font-bold text-sm">
                                                            {student.name.charAt(0).toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <div className="font-semibold text-gray-900">{student.name}</div>
                                                            <div className="text-xs text-gray-500">{student.email}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="flex flex-wrap gap-1">
                                                        {student.classes.map((cls, idx) => (
                                                            <span key={idx} className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-white text-gray-700 border border-gray-200">
                                                                {cls}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-64 text-center p-6">
                                    <div className="h-16 w-16 bg-white rounded-full flex items-center justify-center mb-4">
                                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                        </svg>
                                    </div>
                                    <h3 className="text-lg font-medium text-gray-900">No students found</h3>
                                    <p className="text-sm text-gray-500 mt-1 max-w-sm">
                                        {selectedClass !== 'all' ? 'No students found in this class.' : (searchQuery ? 'Try adjusting your search query.' : 'Students enrolled in your classes will appear here.')}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
