'use client';

import {
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts';

interface Question {
    _id: string;
    text: string;
    type: 'descriptive' | 'single_choice' | 'multiple_choice' | 'true_false';
    points: number;
}

interface Answer {
    questionId: string;
    answer: any;
    marks: number;
}

interface SubmissionData {
    answers: Answer[];
    obtainedMarks: number;
    status: string;
}

interface AssessmentResultsChartsProps {
    questions: Question[];
    submissionData: SubmissionData;
    totalMarks: number;
}

const COLORS = {
    correct: '#10b981',
    incorrect: '#ef4444',
    partial: '#f59e0b',
    notAttempted: '#9ca3af',
    descriptive: '#3b82f6',
};

const QUESTION_TYPE_LABELS: Record<string, string> = {
    descriptive: 'Descriptive',
    single_choice: 'Single Choice',
    multiple_choice: 'Multiple Choice',
    true_false: 'True/False',
};

export default function AssessmentResultsCharts({
    questions,
    submissionData,
    totalMarks,
}: AssessmentResultsChartsProps) {
    // Calculate performance by question type
    const performanceByType = () => {
        const typeData: Record<string, { obtained: number; total: number }> = {};

        questions.forEach((question) => {
            const answer = submissionData.answers.find((a) => a.questionId === question._id);
            const marks = answer?.marks ?? 0;

            if (!typeData[question.type]) {
                typeData[question.type] = { obtained: 0, total: 0 };
            }

            typeData[question.type].obtained += marks;
            typeData[question.type].total += question.points;
        });

        return Object.entries(typeData).map(([type, data]) => ({
            type: QUESTION_TYPE_LABELS[type] || type,
            obtained: data.obtained,
            total: data.total,
            percentage: ((data.obtained / data.total) * 100).toFixed(1),
        }));
    };

    // Calculate answer distribution (correct/incorrect/partial/not attempted)
    const answerDistribution = () => {
        let correct = 0;
        let incorrect = 0;
        let partial = 0;
        let notAttempted = 0;

        questions.forEach((question) => {
            const answer = submissionData.answers.find((a) => a.questionId === question._id);

            // Check if question was attempted
            if (!answer || answer.answer === null || answer.answer === undefined || answer.answer === '' ||
                (Array.isArray(answer.answer) && answer.answer.length === 0)) {
                notAttempted++;
                return;
            }

            const marks = answer.marks ?? 0;

            if (marks === question.points) {
                correct++;
            } else if (marks === 0) {
                incorrect++;
            } else {
                partial++;
            }
        });

        return [
            { name: 'Correct', value: correct, color: COLORS.correct },
            { name: 'Incorrect', value: incorrect, color: COLORS.incorrect },
            { name: 'Partial', value: partial, color: COLORS.partial },
            { name: 'Not Attempted', value: notAttempted, color: COLORS.notAttempted },
        ].filter((item) => item.value > 0);
    };

    // Calculate question-wise performance
    const questionWisePerformance = () => {
        return questions.map((question, index) => {
            const answer = submissionData.answers.find((a) => a.questionId === question._id);

            // Check if question was attempted
            const isAttempted = answer && answer.answer !== null && answer.answer !== undefined &&
                answer.answer !== '' && !(Array.isArray(answer.answer) && answer.answer.length === 0);

            const marks = answer?.marks ?? 0;
            const percentage = (marks / question.points) * 100;

            return {
                name: `Q${index + 1}`,
                obtained: marks,
                total: question.points,
                percentage: percentage.toFixed(1),
                color: !isAttempted
                    ? COLORS.notAttempted
                    : marks === question.points
                        ? COLORS.correct
                        : marks === 0
                            ? COLORS.incorrect
                            : COLORS.partial,
            };
        });
    };

    const typeData = performanceByType();
    const distributionData = answerDistribution();
    const questionData = questionWisePerformance();
    const percentage = ((submissionData.obtainedMarks / totalMarks) * 100).toFixed(1);

    return (
        <div className="space-y-6 mb-8">
            {/* Score Overview Card */}
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-8 rounded-2xl shadow-lg text-white">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h2 className="text-2xl font-bold mb-1">Your Score</h2>
                        <p className="text-indigo-100">Assessment Results</p>
                    </div>
                    <div className="text-right">
                        <div className="text-5xl font-bold">
                            {submissionData.obtainedMarks}/{totalMarks}
                        </div>
                        <div className="text-2xl font-semibold mt-1">{percentage}%</div>
                    </div>
                </div>
                {/* Progress Bar */}
                <div className="w-full bg-white/20 rounded-full h-4 overflow-hidden">
                    <div
                        className="bg-white h-full rounded-full transition-all duration-1000 ease-out"
                        style={{ width: `${percentage}%` }}
                    />
                </div>
                <div className="mt-4 flex items-center gap-2">
                    {parseFloat(percentage) >= 60 ? (
                        <>
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                            </svg>
                            <span className="font-semibold">Great job! Keep it up!</span>
                        </>
                    ) : (
                        <>
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                            </svg>
                            <span className="font-semibold">Keep practicing to improve!</span>
                        </>
                    )}
                </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Performance by Question Type */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Performance by Question Type</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={typeData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="type" tick={{ fontSize: 12 }} />
                            <YAxis tick={{ fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#fff',
                                    border: '1px solid #e5e7eb',
                                    borderRadius: '8px',
                                }}
                            />
                            <Legend />
                            <Bar dataKey="obtained" fill="#6366f1" name="Obtained Marks" radius={[8, 8, 0, 0]} />
                            <Bar dataKey="total" fill="#e0e7ff" name="Total Marks" radius={[8, 8, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Answer Distribution */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Answer Distribution</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={distributionData}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, value, percent }) =>
                                    `${name}: ${value} (${((percent ?? 0) * 100).toFixed(0)}%)`
                                }
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="value"
                            >
                                {distributionData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#fff',
                                    border: '1px solid #e5e7eb',
                                    borderRadius: '8px',
                                }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Question-wise Performance */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Question-wise Performance</h3>
                <ResponsiveContainer width="100%" height={Math.max(300, questions.length * 40)}>
                    <BarChart data={questionData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis type="number" tick={{ fontSize: 12 }} />
                        <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={50} />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: '#fff',
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px',
                            }}
                            formatter={(value: any, name?: string) => {
                                if (name === 'obtained') return [value, 'Obtained'];
                                if (name === 'total') return [value, 'Total'];
                                return [value, name ?? ''];
                            }}
                        />
                        <Bar dataKey="obtained" fill="#6366f1" radius={[0, 8, 8, 0]}>
                            {questionData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
