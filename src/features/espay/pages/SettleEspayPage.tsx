import React, { useState, useCallback, useEffect, useRef } from "react";
import api from '@/shared/api/axiosInstance';
import Formatter from '@/helpers/Formatter';
import AsOfDatePicker from '@/shared/components/AsOfDatePickerComponent';
import { toLocalISO } from '@/shared/utils/helpers';
import { alertFillField, showAlert } from '@/helpers/AlertDialog';

interface HistoryRow {
	cd_history_bgiro: string;
	lease_no: string;
	period: string;
	giro_dt: string;
	nominal: string;
	payment_dt: string;
	voucher: string;
	trcode: string;
	status: string;
	payment: string;
	trans_type: string;
	payment_ref: string;
	payment_date: string;
}

const thCls = "py-2 px-3 text-xs font-medium text-[var(--app-text)] uppercase tracking-wider border border-[var(--app-border)]";
const dateFieldClass =
	'text-[var(--app-text)] [&_label]:!text-[var(--app-text)] [&_input]:!bg-white [&_input]:!text-slate-900 [&_input]:![color-scheme:light]';
const tdCls = "py-2 px-3 whitespace-nowrap text-sm border border-[var(--app-border)]";
const errMsg = (e: any, fallback: string) => e?.response?.data?.error || e?.message || fallback;
const nowTime = () => {
	const d = new Date();
	return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

const centerSelected = (list: HTMLDivElement | null) => {
	const el = list?.querySelector<HTMLElement>('[data-selected="true"]');
	if (list && el) list.scrollTop = el.offsetTop - list.clientHeight / 2 + el.clientHeight / 2;
};

const ClockIcon = () => (
	<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
		<circle cx="12" cy="12" r="9" strokeWidth="2" />
		<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 7v5l3 2" />
	</svg>
);

function TimeField({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
	const [open, setOpen] = useState(false);
	const wrapRef = useRef<HTMLDivElement>(null);
	const hourRef = useRef<HTMLDivElement>(null);
	const minuteRef = useRef<HTMLDivElement>(null);
	const valid = /^\d{2}:\d{2}$/.test(value);
	const hh = valid ? value.slice(0, 2) : '';
	const mm = valid ? value.slice(3, 5) : '';

	useEffect(() => {
		if (!open) return;
		const onDown = (e: MouseEvent) => {
			if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
		};
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); }
		};
		document.addEventListener('mousedown', onDown);
		document.addEventListener('keydown', onKey, true);
		centerSelected(hourRef.current);
		centerSelected(minuteRef.current);
		return () => {
			document.removeEventListener('mousedown', onDown);
			document.removeEventListener('keydown', onKey, true);
		};
	}, [open]);

	const cellCls = (selected: boolean) =>
		`w-full rounded-md py-1.5 text-sm font-mono tabular-nums transition-colors ${selected
			? 'bg-blue-600 text-white font-semibold'
			: 'text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]'}`;

	return (
		<div ref={wrapRef} className="relative">
			<button
				type="button"
				disabled={disabled}
				onClick={() => setOpen(o => !o)}
				aria-haspopup="dialog"
				aria-expanded={open}
				aria-label="Payment Time"
				className={`flex w-36 items-center justify-between gap-2 rounded-md border bg-white px-3 py-2 text-slate-900 outline-none transition
				           focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500
				           ${open ? 'border-blue-500 ring-2 ring-blue-500' : 'border-[var(--app-border)]'}`}
			>
				<span className="font-mono text-sm tabular-nums tracking-wide">{hh || '--'} : {mm || '--'}</span>
				<span className="text-slate-500"><ClockIcon /></span>
			</button>

			{open && (
				<div role="dialog" aria-label="Choose time"
					className="absolute right-0 z-30 mt-2 w-60 rounded-xl border border-[var(--app-border)] bg-[var(--app-card)] p-3 shadow-2xl">
					<div className="mb-2 text-center font-mono text-2xl font-semibold tabular-nums text-[var(--app-text)]">
						{hh || '--'}<span className="mx-1 text-[var(--app-muted)]">:</span>{mm || '--'}
					</div>
					<div className="grid grid-cols-2 gap-2">
						<div>
							<div className="mb-1 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--app-muted)]">Hour</div>
							<div ref={hourRef} className="relative h-44 overflow-y-auto rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] p-1">
								{HOURS.map(h => (
									<button key={h} type="button" data-selected={h === hh}
										onClick={() => onChange(`${h}:${mm || '00'}`)}
										className={cellCls(h === hh)}>
										{h}
									</button>
								))}
							</div>
						</div>
						<div>
							<div className="mb-1 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--app-muted)]">Minute</div>
							<div ref={minuteRef} className="relative h-44 overflow-y-auto rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] p-1">
								{MINUTES.map(m => (
									<button key={m} type="button" data-selected={m === mm}
										onClick={() => { onChange(`${hh || '00'}:${m}`); setOpen(false); }}
										className={cellCls(m === mm)}>
										{m}
									</button>
								))}
							</div>
						</div>
					</div>
					<div className="mt-3 flex items-center justify-between border-t border-[var(--app-border)] pt-2">
						<button type="button" onClick={() => { onChange(nowTime()); setOpen(false); }}
							className="rounded-md px-3 py-1 text-sm font-medium text-blue-600 hover:bg-blue-500/10">
							Now
						</button>
						<button type="button" onClick={() => setOpen(false)}
							className="rounded-md bg-blue-600 px-3 py-1 text-sm font-semibold text-white hover:bg-blue-700">
							Done
						</button>
					</div>
				</div>
			)}
		</div>
	);
}

const SettleEspayPage: React.FC = () => {
	const [idInput, setIdInput] = useState('');
	const [appliedId, setAppliedId] = useState('');
	const [rows, setRows] = useState<HistoryRow[]>([]);
	const [searched, setSearched] = useState(false);
	const [loading, setLoading] = useState(false);

	const [confirmDelete, setConfirmDelete] = useState(false);
	const [deleting, setDeleting] = useState(false);

	const [updateOpen, setUpdateOpen] = useState(false);
	const [payDate, setPayDate] = useState<Date>(new Date());
	const [payTime, setPayTime] = useState(nowTime());
	const [debitFrom, setDebitFrom] = useState('');
	const [updating, setUpdating] = useState(false);

	const load = useCallback(async (id: string) => {
		setLoading(true);
		try {
			const res = await api.get('/SettleEspay/list', { params: { id_trans: id } });
			setRows(res.data?.data ?? []);
			setAppliedId(id);
			setSearched(true);
			return true;
		} catch (e: any) {
			setRows([]);
			setSearched(false);
			showAlert(errMsg(e, 'Failed to load data'), { variant: 'error' });
			return false;
		} finally {
			setLoading(false);
		}
	}, []);

	const handleSearch = async () => {
		const id = idInput.trim();
		if (!id) {
			alertFillField('Please enter ID Transaksi ESPAY');
			return;
		}
		await load(id);
	};

	const handleDelete = async () => {
		setDeleting(true);
		try {
			const res = await api.post('/SettleEspay/delete', { id_trans: appliedId });
			setConfirmDelete(false);
			await load(appliedId);
			showAlert(res.data?.message ?? 'DELETE SUCCESSFUL', { variant: 'success' });
		} catch (e: any) {
			setConfirmDelete(false);
			showAlert(errMsg(e, 'Delete failed'), { variant: 'error' });
		} finally {
			setDeleting(false);
		}
	};

	const openUpdate = () => {
		setPayDate(new Date());
		setPayTime(nowTime());
		setDebitFrom('');
		setUpdateOpen(true);
	};

	const handleUpdate = async () => {
		if (!/^\d{2}:\d{2}$/.test(payTime)) {
			alertFillField('Payment Time is required');
			return;
		}
		if (!debitFrom.trim()) {
			alertFillField('Debit From is required');
			return;
		}
		setUpdating(true);
		try {
			const res = await api.post('/SettleEspay/update', {
				id_trans: appliedId,
				payment_date: `${toLocalISO(payDate).slice(0, 10)} ${payTime}:00`,
				debit_from: debitFrom.trim(),
			});
			setUpdateOpen(false);
			await load(appliedId);
			const n = res.data?.updated ?? 0;
			if (n > 0) {
				showAlert(res.data?.message ?? 'UPDATE SUCCESSFUL', { variant: 'success' });
			} else {
				showAlert('No invoice updated: none match, or they already have a Payment Ref.', { variant: 'warning' });
			}
		} catch (e: any) {
			showAlert(errMsg(e, 'Update failed'), { variant: 'error' });
		} finally {
			setUpdating(false);
		}
	};

	const hasRows = rows.length > 0;
	const actionsDisabled = loading || !searched || !hasRows;

	return (
		<div className="min-h-screen bg-gradient-to-br from-[var(--app-surface)] to-[var(--app-surface-alt)] p-4 md:p-6">
			<div className="max-w-full mx-auto">
				<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-lg p-6 mb-6">
					<div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
						<div>
							<h1 className="text-2xl md:text-3xl font-bold text-[var(--app-text)]">Settle ESPAY</h1>
							<p className="text-[var(--app-text)] mt-1">Search an ESPAY transaction, then reset or settle it</p>
						</div>
						{searched && (
							<span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium self-start md:self-auto">
								Total: {rows.length}
							</span>
						)}
					</div>

					<div className="flex flex-col md:flex-row md:items-end gap-3 mb-6">
						<div className="flex-1 max-w-md">
							<label className="block text-sm font-medium text-[var(--app-text)] mb-1">ID Transaksi ESPAY</label>
							<input
								type="text"
								value={idInput}
								onChange={e => setIdInput(e.target.value)}
								onKeyDown={e => { if (e.key === 'Enter') handleSearch(); }}
								className="w-full px-3 py-2 border border-[var(--app-border)] rounded-md bg-white text-slate-900 placeholder:text-slate-400
								           focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
							/>
						</div>
						<div className="flex gap-2">
							<button
								onClick={handleSearch}
								disabled={loading || !idInput.trim()}
								className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed
								           text-white px-5 py-2 rounded-md text-sm font-semibold transition-colors"
							>
								Search
							</button>
							<button
								onClick={() => setConfirmDelete(true)}
								disabled={actionsDisabled}
								className="bg-red-600 hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed
								           text-white px-5 py-2 rounded-md text-sm font-semibold transition-colors"
							>
								Delete
							</button>
							<button
								onClick={openUpdate}
								disabled={actionsDisabled}
								className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed
								           text-white px-5 py-2 rounded-md text-sm font-semibold transition-colors"
							>
								Update
							</button>
						</div>
					</div>

					<div className="overflow-x-auto rounded-lg border border-[var(--app-border)]">
						<table className="w-full border-collapse">
							<thead className="bg-gradient-to-r from-[var(--app-surface)] to-[var(--app-surface-alt)]">
								<tr>
									<th colSpan={8} className={`${thCls} text-center`}>BGHISTORY</th>
									<th colSpan={2} className={`${thCls} text-center`}>BGIRO</th>
									<th colSpan={3} className={`${thCls} text-center`}>ESPAY_INVOICE</th>
								</tr>
								<tr>
									{['CD_HISTORY_BGIRO', 'LEASE_NO', 'PERIOD', 'GIRO_DT', 'NOMINAL', 'PAYMENT_DT', 'VOUCHER', 'TRCODE',
										'STATUS', 'PAYMENT', 'TRANS_TYPE', 'PAYMENT_REF', 'PAYMENT_DATE'].map(h => (
											<th key={h} className={`${thCls} text-center`}>{h}</th>
										))}
								</tr>
							</thead>
							<tbody>
								{loading ? (
									<tr>
										<td colSpan={13} className="py-10 text-center">
											<div className="flex justify-center">
												<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
											</div>
										</td>
									</tr>
								) : !hasRows ? (
									<tr>
										<td colSpan={13} className="py-10 text-center text-[var(--app-text)]">
											{searched ? 'Data not found' : ''}
										</td>
									</tr>
								) : (
									rows.map((r, i) => (
										<tr key={`${r.cd_history_bgiro}-${r.lease_no}-${r.period}-${i}`}
											className="bg-[var(--app-card)] text-[var(--app-text)] hover:opacity-90 transition-opacity">
											<td className={tdCls}>{r.cd_history_bgiro}</td>
											<td className={tdCls}>{r.lease_no}</td>
											<td className={`${tdCls} text-center`}>{r.period}</td>
											<td className={`${tdCls} text-center`}>{r.giro_dt}</td>
											<td className={`${tdCls} text-center`}>{r.nominal ? Formatter.formatThousands(r.nominal) : ''}</td>
											<td className={`${tdCls} text-center`}>{r.payment_dt}</td>
											<td className={`${tdCls} text-center`}>{r.voucher}</td>
											<td className={`${tdCls} text-center`}>{r.trcode}</td>
											<td className={`${tdCls} text-center`}>{r.status}</td>
											<td className={`${tdCls} text-center`}>{r.payment}</td>
											<td className={`${tdCls} text-center`}>{r.trans_type}</td>
											<td className={`${tdCls} text-center`}>{r.payment_ref}</td>
											<td className={`${tdCls} text-center`}>{r.payment_date}</td>
										</tr>
									))
								)}
							</tbody>
						</table>
					</div>
				</div>
			</div>

			{confirmDelete && (
				<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
					<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
						<div className="p-6">
							<h2 className="text-xl font-bold text-[var(--app-text)] mb-3">Delete history?</h2>
							<p className="text-sm text-[var(--app-text)]">
								This deletes {rows.length} BGHISTORY row(s) for <span className="font-semibold">{appliedId}</span> and
								resets their BGIRO Status and Payment. It cannot be undone.
							</p>
						</div>
						<div className="p-4 border-t border-[var(--app-border)] flex justify-end gap-3">
							<button
								onClick={() => setConfirmDelete(false)}
								disabled={deleting}
								className="px-4 py-2 border border-[var(--app-border)] rounded-md text-sm text-[var(--app-text)] hover:bg-[var(--app-surface)] transition-colors"
							>
								Cancel
							</button>
							<button
								onClick={handleDelete}
								disabled={deleting}
								className="bg-red-600 hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed text-white px-4 py-2 rounded-md text-sm font-semibold transition-colors"
							>
								{deleting ? 'Deleting…' : 'Delete'}
							</button>
						</div>
					</div>
				</div>
			)}

			{updateOpen && (
				<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
					<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-xl w-full max-w-md flex flex-col">
						<div className="flex justify-between items-center p-6 border-b border-[var(--app-border)]">
							<h2 className="text-xl font-bold text-[var(--app-text)]">Update Payment</h2>
							<button onClick={() => !updating && setUpdateOpen(false)} className="text-[var(--app-text)] hover:opacity-70">
								<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
								</svg>
							</button>
						</div>
						<div className="p-6 space-y-4">
							<div>
								<label className="block text-sm font-medium text-[var(--app-text)] mb-1">ID Transaksi ESPAY</label>
								<input
									type="text"
									value={appliedId}
									readOnly
									className="w-full px-3 py-2 border border-[var(--app-border)] rounded-md bg-slate-100 text-slate-600"
								/>
							</div>
							<div>
								<label className="block text-sm font-medium text-[var(--app-text)] mb-1">Payment Date</label>
								<div className="flex items-end gap-2">
									<div className={`flex-1 ${dateFieldClass}`}>
										<AsOfDatePicker
											label=""
											value={payDate}
											onChange={(d) => { if (d) setPayDate(d); }}
											required
										/>
									</div>
									<TimeField value={payTime} onChange={setPayTime} disabled={updating} />
								</div>
							</div>
							<div>
								<label className="block text-sm font-medium text-[var(--app-text)] mb-1">Debit From</label>
								<input
									type="text"
									value={debitFrom}
									onChange={e => setDebitFrom(e.target.value)}
									disabled={updating}
									placeholder="VA number"
									className="w-full px-3 py-2 border border-[var(--app-border)] rounded-md bg-white text-slate-900 placeholder:text-slate-400
									           focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
								/>
							</div>
						</div>
						<div className="p-4 border-t border-[var(--app-border)] flex justify-end gap-3">
							<button
								onClick={() => setUpdateOpen(false)}
								disabled={updating}
								className="px-4 py-2 border border-[var(--app-border)] rounded-md text-sm text-[var(--app-text)] hover:bg-[var(--app-surface)] transition-colors"
							>
								Close
							</button>
							<button
								onClick={handleUpdate}
								disabled={updating}
								className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white px-4 py-2 rounded-md text-sm font-semibold transition-colors"
							>
								{updating ? 'Submitting…' : 'Submit'}
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default SettleEspayPage;