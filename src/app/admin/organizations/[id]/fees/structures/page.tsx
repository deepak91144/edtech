'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { format } from 'date-fns';
import Modal from '@/components/Modal';
import {
    TextField,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    Checkbox,
    ListItemText,
    OutlinedInput,
    SelectChangeEvent,
    Button,
    Card,
    CardContent,
    CardHeader,
    IconButton,
    Chip,
    Typography,
    Stack
} from '@mui/material';
import { Loader2, Plus, Edit2, Trash2, Calendar, School } from 'lucide-react';
import { useToast } from '@/hooks/useToast';

interface FeeStructure {
    _id: string;
    name: string;
    amount: number;
    dueDate: string;
    type: string;
    classIds: { _id: string; name: string }[];
    description?: string;
    academicYear: string;
}

interface ClassOption {
    _id: string;
    name: string;
}

export default function FeeStructuresPage() {
    const params = useParams();
    const currentOrganizationId = params.id as string;
    const [structures, setStructures] = useState<FeeStructure[]>([]);
    const [classes, setClasses] = useState<ClassOption[]>([]);
    const [organizations, setOrganizations] = useState<{ _id: string; name: string }[]>([]);
    const [loading, setLoading] = useState(true);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editId, setEditId] = useState<string | null>(null);
    const { showConfirm, showToast } = useToast();

    // Form States
    const [formData, setFormData] = useState({
        organizationId: currentOrganizationId,
        name: '',
        amount: '',
        dueDate: '',
        type: 'ONE_TIME',
        classIds: [] as string[],
        description: '',
        academicYear: new Date().getFullYear().toString()
    });

    useEffect(() => {
        fetchStructures();
        fetchOrganizations();
    }, [currentOrganizationId]);

    // Fetch classes whenever the selected organization changes in the form
    useEffect(() => {
        if (formData.organizationId) {
            fetchClasses(formData.organizationId);
        }
    }, [formData.organizationId]);

    const fetchOrganizations = async () => {
        try {
            const res = await api.get('/organizations/managed');
            setOrganizations(res.data.organizations || []);
        } catch (error) {
            console.error('Failed to fetch organizations', error);
        }
    };

    const fetchClasses = async (orgId: string) => {
        try {
            const res = await api.get(`/classes?organizationId=${orgId}`);
            setClasses(res.data.classes || []);
        } catch (error) {
            console.error('Failed to fetch classes', error);
            setClasses([]);
        }
    };

    const fetchStructures = async () => {
        try {
            setLoading(true);
            const feesRes = await api.get(`/fees/structure/${currentOrganizationId}`);
            setStructures(Array.isArray(feesRes.data) ? feesRes.data : feesRes.data.data || []);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async () => {
        try {
            const payload: any = {
                organizationId: formData.organizationId,
                name: formData.name,
                amount: Number(formData.amount),
                dueDate: formData.dueDate,
                type: formData.type,
                description: formData.description,
                academicYear: formData.academicYear,
                classIds: formData.classIds
            };

            if (formData.classIds.length === 0) {
                alert('Please select at least one class');
                return;
            }

            if (isEditing && editId) {
                await api.put(`/fees/structure/${editId}`, payload);
                showToast('Fee Structure Updated', 'success');
            } else {
                await api.post('/fees/structure', payload);
                showToast('Fee Structure Created', 'success');
            }

            setIsCreateOpen(false);
            resetForm();
            fetchStructures();
        } catch (error: any) {
            console.error(error);
            const errorMessage = error.response?.data?.message || error.response?.data?.errors?.[0]?.msg || 'Something went wrong';
            showToast(errorMessage, 'error');
        }
    };

    const handleEdit = (structure: FeeStructure) => {
        setFormData({
            organizationId: currentOrganizationId,
            name: structure.name,
            amount: String(structure.amount),
            dueDate: structure.dueDate ? structure.dueDate.split('T')[0] : '',
            type: structure.type,
            classIds: structure.classIds.map(c => c._id),
            description: structure.description || '',
            academicYear: structure.academicYear
        });
        setEditId(structure._id);
        setIsEditing(true);
        setIsCreateOpen(true);
    };

    const handleDelete = async (id: string, name: string) => {
        showConfirm({
            title: 'Delete Fee Structure?',
            message: `Are you sure you want to delete "${name}"? This action cannot be undone.`,
            confirmText: 'Delete',
            cancelText: 'Cancel',
            type: 'danger',
            onConfirm: async () => {
                try {
                    await api.delete(`/fees/structure/${id}`);
                    showToast('Fee Structure Deleted', 'success');
                    fetchStructures();
                } catch (error) {
                    console.error(error);
                    showToast('Failed to delete', 'error');
                }
            }
        });
    };

    const resetForm = () => {
        setFormData({
            organizationId: currentOrganizationId,
            name: '',
            amount: '',
            dueDate: '',
            type: 'ONE_TIME',
            classIds: [] as string[],
            description: '',
            academicYear: new Date().getFullYear().toString()
        });
        setIsEditing(false);
        setEditId(null);
    };

    if (loading) return <Loader2 className="h-8 w-8 animate-spin" />;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">Fee Structures</h1>
                    <p className="text-muted-foreground">Define fees for different classes.</p>
                </div>
                <button
                    onClick={() => {
                        resetForm();
                        setIsCreateOpen(true);
                    }}
                    className="inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors shadow-sm"
                >
                    <Plus className="mr-2 h-4 w-4" /> Create New Fee
                </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {structures.map(structure => (
                    <Card
                        key={structure._id}
                        sx={{
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            borderRadius: 4,
                            border: '1px solid rgba(0,0,0,0.05)',
                            boxShadow: '0 10px 40px -10px rgba(0,0,0,0.1)',
                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                            '&:hover': {
                                transform: 'translateY(-8px)',
                                boxShadow: '0 20px 40px -10px rgba(0,0,0,0.2)',
                                borderColor: 'primary.main',
                                borderWidth: '1px'
                            }
                        }}
                    >
                        <CardHeader
                            action={
                                <div className="flex gap-1">
                                    <IconButton size="small" onClick={() => handleEdit(structure)}>
                                        <Edit2 className="h-4 w-4 text-gray-500" />
                                    </IconButton>
                                    <IconButton size="small" onClick={() => handleDelete(structure._id, structure.name)} color="error">
                                        <Trash2 className="h-4 w-4" />
                                    </IconButton>
                                </div>
                            }
                            title={
                                <Typography variant="h6" fontWeight="bold" color="text.primary" sx={{ fontSize: '1.1rem' }}>
                                    {structure.name}
                                </Typography>
                            }
                            subheader={
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                                    <Calendar className="h-3 w-3" /> {structure.academicYear}
                                </Typography>
                            }
                            sx={{ pb: 1, px: 2.5, pt: 2.5 }}
                        />
                        <CardContent sx={{ flexGrow: 1, px: 2.5 }}>
                            <div className="mb-4">
                                <Typography variant="h3" color="primary.main" fontWeight="800" sx={{ fontSize: '2rem' }}>
                                    ₹{structure.amount}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 1, minHeight: '2.5em', lineHeight: 1.6 }}>
                                    {structure.description || 'No description provided.'}
                                </Typography>
                            </div>

                            <Stack spacing={2.5}>
                                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1.5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                        <School className="h-3 w-3" /> Assigned Classes
                                    </Typography>
                                    <div className="flex flex-wrap gap-1.5">
                                        {structure.classIds && structure.classIds.length > 0 ? (
                                            structure.classIds.map(c => (
                                                <Chip
                                                    key={c._id}
                                                    label={c.name}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: 'white',
                                                        border: '1px solid #e2e8f0',
                                                        fontSize: '0.7rem',
                                                        fontWeight: 500,
                                                        color: '#475569'
                                                    }}
                                                />
                                            ))
                                        ) : (
                                            <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>No classes assigned</Typography>
                                        )}
                                    </div>
                                </div>

                                <div className="flex justify-between items-center text-sm border-t border-gray-100 pt-3">
                                    <div className="flex flex-col">
                                        <span className="text-gray-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">Due Date</span>
                                        <span className="font-semibold text-gray-700 text-sm">{structure.dueDate ? format(new Date(structure.dueDate), 'PP') : 'N/A'}</span>
                                    </div>
                                    <div className="flex flex-col text-right">
                                        <span className="text-gray-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">Type</span>
                                        <Chip
                                            label={structure.type}
                                            size="small"
                                            color={structure.type === 'ONE_TIME' ? 'info' : 'secondary'}
                                            variant="filled"
                                            sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700 }}
                                        />
                                    </div>
                                </div>
                            </Stack>
                        </CardContent>
                    </Card>
                ))}
                {structures.length === 0 && <p className="text-muted-foreground col-span-full text-center py-10">No fee structures found.</p>}
            </div>

            <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title={isEditing ? "Edit Fee Structure" : "Create Fee Structure"}>
                <div className="grid gap-4 py-4">
                    <FormControl fullWidth>
                        <InputLabel>Organization</InputLabel>
                        <Select
                            value={formData.organizationId}
                            label="Organization"
                            onChange={(e: SelectChangeEvent) => {
                                setFormData({
                                    ...formData,
                                    organizationId: e.target.value,
                                    classIds: []
                                });
                            }}
                        >
                            {organizations.map(org => (
                                <MenuItem key={org._id} value={org._id}>{org.name}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    <TextField
                        label="Name"
                        variant="outlined"
                        fullWidth
                        value={formData.name}
                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                    />

                    <TextField
                        label="Amount"
                        type="number"
                        variant="outlined"
                        fullWidth
                        value={formData.amount}
                        onChange={e => setFormData({ ...formData, amount: e.target.value })}
                    />

                    <TextField
                        label="Due Date"
                        type="date"
                        variant="outlined"
                        fullWidth
                        InputLabelProps={{ shrink: true }}
                        value={formData.dueDate}
                        onChange={e => setFormData({ ...formData, dueDate: e.target.value })}
                    />

                    <FormControl fullWidth>
                        <InputLabel>Type</InputLabel>
                        <Select
                            value={formData.type}
                            label="Type"
                            onChange={(e: SelectChangeEvent) => setFormData({ ...formData, type: e.target.value })}
                        >
                            <MenuItem value="ONE_TIME">One Time</MenuItem>
                            <MenuItem value="RECURRING">Recurring</MenuItem>
                        </Select>
                    </FormControl>

                    <TextField
                        label="Academic Year"
                        variant="outlined"
                        fullWidth
                        value={formData.academicYear}
                        onChange={e => setFormData({ ...formData, academicYear: e.target.value })}
                    />

                    <FormControl fullWidth>
                        <InputLabel>Classes</InputLabel>
                        <Select<string[]>
                            multiple
                            value={formData.classIds}
                            onChange={(e: SelectChangeEvent<typeof formData.classIds>) => {
                                const {
                                    target: { value },
                                } = e;
                                setFormData({
                                    ...formData,
                                    classIds: typeof value === 'string' ? value.split(',') : value,
                                });
                            }}
                            input={<OutlinedInput label="Classes" />}
                            renderValue={(selected) => `${selected.length} class${selected.length !== 1 ? 'es' : ''} selected`}
                        >
                            {classes.map((c) => (
                                <MenuItem key={c._id} value={c._id}>
                                    <Checkbox checked={formData.classIds.indexOf(c._id) > -1} />
                                    <ListItemText primary={c.name} />
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                </div>
                <div className="flex justify-end mt-4">
                    <Button
                        variant="contained"
                        onClick={handleCreate}
                        color="primary"
                    >
                        {isEditing ? 'Update' : 'Create'}
                    </Button>
                </div>
            </Modal>
        </div>
    );
}
