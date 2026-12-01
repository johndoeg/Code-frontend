import React, { useEffect, useState, useCallback } from "react";
import api from '@/shared/api/axiosInstance';
import Pagination from '@/helpers/Pagination';
import { DEFAULT_PAGE_LIMIT } from '@/shared/constants/DefaultValue';
import AsOfDatePicker from '@/shared/components/AsOfDatePickerComponent';
import { alertFillField, showAlert } from '@/helpers/AlertDialog';

type MemoType = "NW" | "RL" | "RS" | "";

interface Option { value: string; label: string }
interface Branch { branch_cd: string; branch_name: string }
interface Division { div_id: string; div_desc: string }
interface Position { position_id: string; position_desc: string }
interface Employee { employee_id: string; employee_fullname: string }

interface MemoRow {
	id: string;
	memo_type: MemoType;
	memo_type_desc: string;
	memo_date: string;
	employee_id: string;
	employee_fullname: string;
	branch_name: string;
	div_desc: string;
	position_desc: string;
	facility: string;
	email: string;
	new_branch: string;
	new_position: string;
	email_off: string;
	app_off: string;
	lewat: string;
	cancel: string;
}

interface MemoFormState {
	memo_id: string;
	memo_type: MemoType;
	employee_fullname: string;
	employee_id_old: string;
	employee_id: string;
	branch_cd: string;
	div_id: string;
	position_id: string;
	facility_laptop: boolean;
	facility_email: boolean;
	facility_app: boolean;
	reloc_branch: boolean;
	new_branch: string;
	reloc_position: boolean;
	new_position: string;
}

const EMPTY_FORM: MemoFormState = {
	memo_id: "0", memo_type: "",
	employee_fullname: "", employee_id_old: "", employee_id: "",
	branch_cd: "", div_id: "", position_id: "",
	facility_laptop: false, facility_email: false, facility_app: false,
	reloc_branch: false, new_branch: "", reloc_position: false, new_position: "",
};

const PAGE_SIZE = DEFAULT_PAGE_LIMIT;

const dateFieldClass =
	'text-[var(--app-text)] [&_label]:!text-[var(--app-text)] [&_input]:!bg-white [&_input]:!text-slate-900 [&_input]:![color-scheme:light]';

const ddmmToDate = (v: string): Date | null => {
	const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(v || "");
	if (!m) return null;
	const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
	return isNaN(d.getTime()) ? null : d;
};

const dateToDDMMYYYY = (d: Date | null): string => {
	if (!d || isNaN(d.getTime())) return "";
	const day = String(d.getDate()).padStart(2, "0");
	const month = String(d.getMonth() + 1).padStart(2, "0");
	return `${day}-${month}-${d.getFullYear()}`;
};

const isOn = (v: unknown): boolean => ["1", "TRUE", "Y", "YES"].includes(String(v ?? "").trim().toUpperCase());

const startOfToday = (): Date => {
	const d = new Date();
	d.setHours(0, 0, 0, 0);
	return d;
};

const MEMO_DATE_LABEL: Record<MemoType, string> = {
	NW: "Join Date *", RL: "Relocation Date *", RS: "Resign Date *", "": "Memo Date *",
};

const FormRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
	<div className="grid grid-cols-3 gap-2 items-start mb-3">
		<label className="col-span-1 text-sm font-medium text-[var(--app-text)] pt-2">{label}</label>
		<div className="col-span-2">{children}</div>
	</div>
);

const inputCls = "w-full border border-[var(--app-border)] rounded-lg px-3 py-2 text-sm bg-white text-slate-900 [&>option]:bg-white [&>option]:text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:bg-slate-100 disabled:text-slate-500";
const selectCls = inputCls;

const EmployeeMemoPage: React.FC = () => {
	const [isHr, setIsHr] = useState(false);
	const [isIt, setIsIt] = useState(false);

	const [memoTypes, setMemoTypes] = useState<Option[]>([]);
	const [employees, setEmployees] = useState<Employee[]>([]);
	const [branches, setBranches] = useState<Branch[]>([]);
	const [divisions, setDivisions] = useState<Division[]>([]);
	const [positionsAll, setPositionsAll] = useState<Position[]>([]);
	const [formPositions, setFormPositions] = useState<Position[]>([]);

	const [memoFrom, setMemoFrom] = useState<Date | null>(null);
	const [memoTo, setMemoTo] = useState<Date | null>(null);

	const [rows, setRows] = useState<MemoRow[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const [page, setPage] = useState(1);
	const totalPages = Math.ceil(rows.length / PAGE_SIZE);
	const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
	const startIndex = (page - 1) * PAGE_SIZE + 1;

	const [memoModalOpen, setMemoModalOpen] = useState(false);
	const [cancelModalOpen, setCancelModalOpen] = useState(false);
	const [emailModalOpen, setEmailModalOpen] = useState(false);
	const [isEditMode, setIsEditMode] = useState(false);

	const [form, setForm] = useState<MemoFormState>(EMPTY_FORM);
	const [memoDt, setMemoDt] = useState<Date | null>(null);
	const [emailOffDate, setEmailOffDate] = useState<Date | null>(null);
	const [appOffDate, setAppOffDate] = useState<Date | null>(null);

	const [cancelId, setCancelId] = useState("");
	const [cancelReason, setCancelReason] = useState("");
	const [emailId, setEmailId] = useState("");
	const [emailVal, setEmailVal] = useState("");
	const [saving, setSaving] = useState(false);

	const runSearch = useCallback(async (from: Date | null, to: Date | null) => {
		setLoading(true);
		setError(null);
		setPage(1);
		try {
			const res = await api.get('/Employee/memo/search', {
				params: from && to
					? { memo_from: dateToDDMMYYYY(from), memo_to: dateToDDMMYYYY(to) }
					: { memo_from: "", memo_to: "" },
			});
			setRows(Array.isArray(res.data) ? res.data : []);
		} catch (err: any) {
			setError(err?.response?.data?.error || "Search failed. Please try again.");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		runSearch(null, null);
		const load = async () => {
			try {
				const [role, types, emps, brs, divs, posAll] = await Promise.all([
					api.get('/Employee/memo/role'),
					api.get('/Employee/memo/memo-types'),
					api.get('/Employee/memo/employees'),
					api.get('/Employee/memo/branches'),
					api.get('/Employee/memo/divisions'),
					api.get('/Employee/memo/positions-all'),
				]);
				setIsHr(role.data.is_hr);
				setIsIt(role.data.is_it);
				setMemoTypes(types.data);
				setEmployees(emps.data);
				setBranches(brs.data);
				setDivisions(divs.data);
				setPositionsAll(posAll.data);
			} catch {
				setError("Failed to load page data.");
			}
		};
		load();
	}, []);

	const handleSearch = () => runSearch(memoFrom, memoTo);

	const setField = <K extends keyof MemoFormState>(key: K, val: MemoFormState[K]) =>
		setForm(f => ({ ...f, [key]: val }));

	const loadPositionsByDiv = async (div_id: string) => {
		if (!div_id) { setFormPositions([]); return; }
		const res = await api.get('/Employee/memo/positions', { params: { div_id } });
		setFormPositions(res.data);
	};

	const handleDivChange = async (div_id: string) => {
		setField("div_id", div_id);
		setField("position_id", "");
		await loadPositionsByDiv(div_id);
	};

	const handleEmployeeSelect = async (employee_id: string) => {
		setField("employee_id_old", employee_id);
		if (!employee_id) return;
		try {
			const res = await api.get(`/Employee/memo/employee/${employee_id}`);
			const d = res.data;
			setForm(f => ({
				...f,
				employee_id: d.employee_id,
				branch_cd: d.branch_cd,
				div_id: d.div_id,
				position_id: d.position_id,
				employee_id_old: employee_id,
			}));
			setFormPositions(d.positions);
		} catch {
			showAlert("Data Not Found!", { variant: "warning" });
		}
	};

	const openAddModal = () => {
		setForm(EMPTY_FORM);
		setFormPositions([]);
		setMemoDt(null);
		setEmailOffDate(null);
		setAppOffDate(null);
		setIsEditMode(false);
		setMemoModalOpen(true);
	};

	const openEditModal = async (memo_id: string) => {
		try {
			const res = await api.get(`/Employee/memo/detail/${memo_id}`);
			const d = res.data;
			setFormPositions(d.positions);
			setMemoDt(ddmmToDate(d.memo_date));
			setEmailOffDate(ddmmToDate(d.email_offdate));
			setAppOffDate(ddmmToDate(d.app_offdate));
			setForm({
				memo_id,
				memo_type: d.memo_type as MemoType,
				employee_fullname: d.employee_fullname,
				employee_id_old: d.employee_id,
				employee_id: d.employee_id,
				branch_cd: d.branch_cd,
				div_id: d.div_id,
				position_id: d.position_id,
				facility_laptop: isOn(d.facility_laptop),
				facility_email: isOn(d.facility_email),
				facility_app: isOn(d.facility_app),
				reloc_branch: !!d.new_branch,
				new_branch: d.new_branch,
				reloc_position: !!d.new_position,
				new_position: d.new_position,
			});
			setIsEditMode(true);
			setMemoModalOpen(true);
		} catch {
			showAlert("Data Not Found!", { variant: "warning" });
		}
	};

	const handleSaveMemo = async () => {
		const { memo_type, employee_id, employee_fullname, branch_cd, div_id, position_id } = form;
		if (!memo_type || !memoDt || !position_id || !branch_cd || !div_id) {
			alertFillField("Please fill all required fields.");
			return;
		}
		
		if (memo_type === "NW" && !employee_fullname) {
			alertFillField("Please fill Employee Fullname.");
			return;
		}
		
		if ((memo_type === "RL" || memo_type === "RS") && !employee_id) {
			alertFillField("Please select an employee.");
			return;
		}

		const fullname = memo_type === "NW"
			? form.employee_fullname
			: employees.find(e => e.employee_id === form.employee_id_old)?.employee_fullname ?? "";

		setSaving(true);
		try {
			const res = await api.post('/Employee/memo/save', {
				memo_id: form.memo_id,
				memo_type,
				memo_dt: dateToDDMMYYYY(memoDt),
				employee_id,
				employee_fullname: fullname,
				branch_cd,
				div_id,
				position_id,
				facility_laptop: form.facility_laptop ? 1 : 0,
				facility_email: form.facility_email ? 1 : 0,
				facility_app: form.facility_app ? 1 : 0,
				new_branch: memo_type === "RL" && form.reloc_branch ? form.new_branch : "",
				new_position: memo_type === "RL" && form.reloc_position ? form.new_position : "",
				email_off: memo_type === "RS" ? dateToDDMMYYYY(emailOffDate) : "",
				app_off: memo_type === "RS" ? dateToDDMMYYYY(appOffDate) : "",
			});
			showAlert(res.data.message, { variant: res.data.success === false ? "error" : "success" });
			setMemoModalOpen(false);
			handleSearch();
		} catch (err: any) {
			showAlert(err?.response?.data?.message || "Save failed. Please try again.", { variant: "error" });
		} finally {
			setSaving(false);
		}
	};

	const handleCancelMemo = async () => {
		if (!cancelReason.trim()) { alertFillField("Please enter a cancel reason."); return; }
		try {
			const res = await api.post('/Employee/memo/cancel', {
				memo_id: cancelId, cancel_reason: cancelReason,
			});
			showAlert(res.data.message, { variant: res.data.success === false ? "error" : "success" });
			setCancelModalOpen(false);
			setCancelReason("");
			handleSearch();
		} catch (err: any) {
			showAlert(err?.response?.data?.message || "Failed", { variant: "error" });
		}
	};

	const handleEmailUpdate = async () => {
		if (!emailVal.trim()) { alertFillField("Please enter an email."); return; }
		try {
			const res = await api.post('/Employee/memo/email', {
				memo_id: emailId, email: emailVal,
			});
			showAlert(res.data.message, { variant: res.data.success === false ? "error" : "success" });
			setEmailModalOpen(false);
			setEmailVal("");
			handleSearch();
		} catch (err: any) {
			showAlert(err?.response?.data?.message || "Failed", { variant: "error" });
		}
	};

	const memoType = form.memo_type;
	const isNW = memoType === "NW";
	const isRL = memoType === "RL";
	const isRS = memoType === "RS";
	const isOldEmp = isRL || isRS;
	const fieldLocked = isEditMode;

	const renderInfoCell = (row: MemoRow) => {
		if (row.memo_type === "NW") return <><strong>Facility:</strong> {row.facility}<br /><strong>Email:</strong> {row.email}</>;
		if (row.memo_type === "RL") return <><strong>New Branch:</strong> {row.new_branch}<br /><strong>New Position:</strong> {row.new_position}</>;
		if (row.memo_type === "RS") return <><strong>Email Off:</strong> {row.email_off}<br /><strong>App Off:</strong> {row.app_off}</>;
		return null;
	};

	const CloseIcon = () => (
		<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
			<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
		</svg>
	);

	return (
		<div className="min-h-screen bg-gradient-to-br from-[var(--app-surface)] to-[var(--app-surface-alt)] p-4 md:p-6">
			<div className="max-w-full mx-auto">

				<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-lg p-6">
					<h1 className="text-2xl md:text-3xl font-bold text-[var(--app-text)] mb-6">Employee Memo</h1>

					{error && (
						<div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>
					)}

					<div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
						<div className={dateFieldClass}>
							<AsOfDatePicker
								label="Memo Date From"
								value={memoFrom}
								onChange={(date: Date | null) => {
									setMemoFrom(date);
									if (date && memoTo && date > memoTo) setMemoTo(date);
								}}
								maxDate={memoTo ?? undefined}
							/>
						</div>
						<div className={dateFieldClass}>
							<AsOfDatePicker
								label="Memo Date To"
								value={memoTo}
								onChange={(date: Date | null) => setMemoTo(date)}
								minDate={memoFrom ?? undefined}
							/>
						</div>
					</div>

					<button
						onClick={handleSearch}
						disabled={loading}
						className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-lg text-sm font-medium transition-colors"
					>
						{loading ? "Searching…" : "Search"}
					</button>
				</div>

				<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-lg p-6">
					<div className="overflow-x-auto rounded-xl border border-[var(--app-border)]">
						<table className="w-full text-sm">
							<thead className="bg-gradient-to-r from-[var(--app-surface-alt)] to-[var(--app-surface)]">
								<tr>
									{["No.", "Memo Type", "Memo Date", "Employee Data", "Facility / Relocation / Resign Info"].map((h, i) => (
										<th key={i} className="py-3 px-4 text-left text-xs font-semibold text-[var(--app-text)] uppercase tracking-wider border border-[var(--app-border)] whitespace-nowrap">
											{h}
										</th>
									))}
									<th className="py-3 px-4 border border-[var(--app-border)]">
										{isHr && (
											<button onClick={openAddModal} className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-medium">
												Add
											</button>
										)}
									</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-[var(--app-border)]">
								{loading ? (
									<tr>
										<td colSpan={6} className="py-14 text-center text-[var(--app-text)]">
											<div className="flex justify-center">
												<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
											</div>
										</td>
									</tr>
								) : pageRows.length === 0 ? (
									<tr>
										<td colSpan={6} className="py-14 text-center text-[var(--app-text)]">No records found</td>
									</tr>
								) : (
									pageRows.map((row, idx) => (
										<tr key={`${row.id}-${idx}`} className={idx % 2 === 0 ? "bg-[var(--app-card)]" : "bg-[var(--app-surface)]"}>
											<td className="py-2 px-4 text-center border-b border-[var(--app-border)]">{startIndex + idx}</td>
											<td className="py-2 px-4 border-b border-[var(--app-border)]">{row.memo_type_desc}</td>
											<td className="py-2 px-4 whitespace-nowrap border-b border-[var(--app-border)]">{row.memo_date}</td>
											<td className="py-2 px-4 border-b border-[var(--app-border)] text-xs leading-5">
												<strong>ID:</strong> {row.employee_id}<br />
												<strong>Name:</strong> {row.employee_fullname}<br />
												<strong>Branch:</strong> {row.branch_name}<br />
												<strong>Division:</strong> {row.div_desc}<br />
												<strong>Position:</strong> {row.position_desc}
											</td>
											<td className="py-2 px-4 border-b border-[var(--app-border)] text-xs leading-5">
												{renderInfoCell(row)}
											</td>
											<td className="py-2 px-4 border-b border-[var(--app-border)]">
												<div className="flex flex-col gap-1">
													{row.cancel === "1" ? (
														<span className="text-xs text-red-500 font-semibold">Cancel</span>
													) : (
														<>
															{isHr && row.lewat === "0" && (
																<>
																	<button onClick={() => openEditModal(row.id)} className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium">
																		Edit
																	</button>
																	<button onClick={() => { setCancelId(row.id); setCancelModalOpen(true); }} className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-medium">
																		Cancel
																	</button>
																</>
															)}
															{isIt && row.memo_type === "NW" && row.email === "" && (
																<button onClick={() => { setEmailId(row.id); setEmailModalOpen(true); }} className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium">
																	Edit
																</button>
															)}
														</>
													)}
												</div>
											</td>
										</tr>
									))
								)}
							</tbody>
						</table>
					</div>

					{!loading && rows.length > PAGE_SIZE && (
						<Pagination page={page} totalPages={totalPages} onPageChange={setPage}
							totalItems={rows.length} itemsPerPage={PAGE_SIZE} className="mt-6" />
					)}
				</div>
			</div>

			{memoModalOpen && (
				<div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 p-4 overflow-y-auto">
					<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-2xl w-full max-w-xl my-8">
						<div className="flex justify-between items-center p-6 border-b">
							<h2 className="text-lg font-bold text-[var(--app-text)]">{isEditMode ? "Edit Memo" : "Add Memo"}</h2>
							<button onClick={() => setMemoModalOpen(false)} className="text-[var(--app-text)] opacity-80 hover:opacity-100"><CloseIcon /></button>
						</div>

						<div className="p-6 space-y-1">
							<FormRow label="Memo Type *">
								<select value={form.memo_type} disabled={fieldLocked}
									onChange={e => setField("memo_type", e.target.value as MemoType)}
									className={selectCls}>
									<option value="">Select</option>
									{memoTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
								</select>
							</FormRow>

							<FormRow label={MEMO_DATE_LABEL[form.memo_type]}>
								<div className={dateFieldClass}><AsOfDatePicker label="" value={memoDt} onChange={(d: Date | null) => setMemoDt(d)} minDate={startOfToday()} required /></div>
							</FormRow>

							<FormRow label="Employee Fullname *">
								{isNW ? (
									<input type="text" value={form.employee_fullname} disabled={fieldLocked}
										onChange={e => setField("employee_fullname", e.target.value)} className={inputCls} />
								) : (
									<select value={form.employee_id_old} disabled={fieldLocked}
										onChange={e => handleEmployeeSelect(e.target.value)} className={selectCls}>
										<option value="">Select</option>
										{employees.map(e => <option key={e.employee_id} value={e.employee_id}>{e.employee_fullname}</option>)}
									</select>
								)}
							</FormRow>

							<FormRow label="Employee ID *">
								<input type="text" value={form.employee_id} disabled={isOldEmp || fieldLocked}
									onChange={e => setField("employee_id", e.target.value)} className={inputCls} />
							</FormRow>

							<FormRow label="Branch *">
								<select value={form.branch_cd} disabled={isOldEmp || fieldLocked}
									onChange={e => setField("branch_cd", e.target.value)} className={selectCls}>
									<option value="">Select</option>
									{branches.map(b => <option key={b.branch_cd} value={b.branch_cd}>{b.branch_name}</option>)}
								</select>
							</FormRow>

							<FormRow label="Division *">
								<select value={form.div_id} disabled={isOldEmp || fieldLocked}
									onChange={e => handleDivChange(e.target.value)} className={selectCls}>
									<option value="">Select</option>
									{divisions.map(d => <option key={d.div_id} value={d.div_id}>{d.div_desc}</option>)}
								</select>
							</FormRow>

							<FormRow label="Position *">
								<select value={form.position_id} disabled={isOldEmp || fieldLocked}
									onChange={e => setField("position_id", e.target.value)} className={selectCls}>
									<option value="">Select</option>
									{formPositions.map(p => <option key={p.position_id} value={p.position_id}>{p.position_desc}</option>)}
								</select>
							</FormRow>

							{isNW && (
								<div className="border border-[var(--app-border)] rounded-lg p-4 space-y-2 bg-[var(--app-surface)]">
									<p className="text-xs font-semibold text-[var(--app-text)] uppercase tracking-wider mb-2">Facilities</p>
									{([
										{ key: "facility_laptop" as const, label: "Laptop" },
										{ key: "facility_email" as const, label: "Email" },
										{ key: "facility_app" as const, label: "Application" },
									] as const).map(f => (
										<label key={f.key} className="flex items-center gap-2 text-sm text-[var(--app-text)] cursor-pointer">
											<input type="checkbox" checked={form[f.key] as boolean}
												onChange={e => setField(f.key, e.target.checked)}
												className="w-4 h-4 accent-blue-600" />
											{f.label}
										</label>
									))}
								</div>
							)}

							{isRL && (
								<div className="border border-[var(--app-border)] rounded-lg p-4 space-y-3 bg-[var(--app-surface)]">
									<p className="text-xs font-semibold text-[var(--app-text)] uppercase tracking-wider mb-2">Relocation</p>
									<div className="space-y-2">
										<label className="flex items-center gap-2 text-sm text-[var(--app-text)] cursor-pointer">
											<input type="checkbox" checked={form.reloc_branch}
												onChange={e => setField("reloc_branch", e.target.checked)}
												className="w-4 h-4 accent-blue-600" />
											New Branch
										</label>
										<select value={form.new_branch} onChange={e => setField("new_branch", e.target.value)} className={selectCls}>
											<option value="">Select</option>
											{branches.map(b => <option key={b.branch_cd} value={b.branch_cd}>{b.branch_name}</option>)}
										</select>
									</div>
									<div className="space-y-2">
										<label className="flex items-center gap-2 text-sm text-[var(--app-text)] cursor-pointer">
											<input type="checkbox" checked={form.reloc_position}
												onChange={e => setField("reloc_position", e.target.checked)}
												className="w-4 h-4 accent-blue-600" />
											New Position
										</label>
										<select value={form.new_position} onChange={e => setField("new_position", e.target.value)} className={selectCls}>
											<option value="">Select</option>
											{positionsAll.map(p => <option key={p.position_id} value={p.position_id}>{p.position_desc}</option>)}
										</select>
									</div>
								</div>
							)}

							{isRS && (
								<div className="border border-[var(--app-border)] rounded-lg p-4 space-y-3 bg-[var(--app-surface)]">
									<p className="text-xs font-semibold text-[var(--app-text)] uppercase tracking-wider mb-2">Resign Details</p>
									<FormRow label="Email Off Date">
										<div className={dateFieldClass}><AsOfDatePicker label="" value={emailOffDate} onChange={(d: Date | null) => setEmailOffDate(d)} minDate={startOfToday()} /></div>
									</FormRow>
									<FormRow label="Application Off Date">
										<div className={dateFieldClass}><AsOfDatePicker label="" value={appOffDate} onChange={(d: Date | null) => setAppOffDate(d)} minDate={startOfToday()} /></div>
									</FormRow>
								</div>
							)}
						</div>

						<div className="flex justify-end gap-3 p-6 border-t">
							<button onClick={() => setMemoModalOpen(false)} className="px-4 py-2 border border-[var(--app-border)] rounded-lg text-[var(--app-text)] hover:bg-[var(--app-surface)] text-sm">Close</button>
							<button onClick={handleSaveMemo} disabled={saving} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-lg text-sm font-medium">
								{saving ? "Saving…" : "Submit"}
							</button>
						</div>
					</div>
				</div>
			)}

			{cancelModalOpen && (
				<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
					<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-2xl w-full max-w-md">
						<div className="flex justify-between items-center p-6 border-b">
							<h2 className="text-lg font-bold text-[var(--app-text)]">Cancel Memo</h2>
							<button onClick={() => setCancelModalOpen(false)} className="text-[var(--app-text)] opacity-80 hover:opacity-100"><CloseIcon /></button>
						</div>
						<div className="p-6">
							<FormRow label="Cancel Reason *">
								<input type="text" value={cancelReason} maxLength={200}
									onChange={e => setCancelReason(e.target.value)} className={inputCls} />
							</FormRow>
						</div>
						<div className="flex justify-end gap-3 p-6 border-t">
							<button onClick={() => setCancelModalOpen(false)} className="px-4 py-2 border border-[var(--app-border)] rounded-lg text-[var(--app-text)] hover:bg-[var(--app-surface)] text-sm">Close</button>
							<button onClick={handleCancelMemo} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium">Submit</button>
						</div>
					</div>
				</div>
			)}

			{emailModalOpen && (
				<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
					<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-2xl w-full max-w-md">
						<div className="flex justify-between items-center p-6 border-b">
							<h2 className="text-lg font-bold text-[var(--app-text)]">Update Email</h2>
							<button onClick={() => setEmailModalOpen(false)} className="text-[var(--app-text)] opacity-80 hover:opacity-100"><CloseIcon /></button>
						</div>
						<div className="p-6">
							<FormRow label="Email *">
								<input type="text" value={emailVal} maxLength={200}
									onChange={e => setEmailVal(e.target.value)} className={inputCls} />
							</FormRow>
						</div>
						<div className="flex justify-end gap-3 p-6 border-t">
							<button onClick={() => setEmailModalOpen(false)} className="px-4 py-2 border border-[var(--app-border)] rounded-lg text-[var(--app-text)] hover:bg-[var(--app-surface)] text-sm">Close</button>
							<button onClick={handleEmailUpdate} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium">Submit</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default EmployeeMemoPage;