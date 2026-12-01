import React, { useState } from 'react';
import api from '@/shared/api/axiosInstance';
import { alertFillField, showAlert } from '@/helpers/AlertDialog';

interface InsuranceRow {
	appl_no: string;
	year_no: number;
	ins_amt: number;
	rate_premi: number;
	prer_amt: number;
	prep_amt: number;
}

interface SearchResponse {
	status: 'ok' | 'approved' | 'not_found' | 'error';
	message?: string;
	customer_name?: string;
	ins_company?: string;
	rows?: InsuranceRow[];
}

const fmt = (n: number) => (n ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 });

const EditInsurancePage: React.FC = () => {
	const [camNo, setCamNo] = useState('');
	const [customerName, setCustomerName] = useState('');
	const [insCompany, setInsCompany] = useState('');
	const [rows, setRows] = useState<InsuranceRow[]>([]);
	const [searching, setSearching] = useState(false);
	const [saving, setSaving] = useState(false);
	const [calculated, setCalculated] = useState(false);
	const [loaded, setLoaded] = useState(false);

	const reset = () => {
		setCamNo('');
		setCustomerName('');
		setInsCompany('');
		setRows([]);
		setCalculated(false);
		setLoaded(false);
	};

	const handleSearch = async () => {
		if (!camNo.trim().length) {
			alertFillField('Please type CAM No. first');
			return;
		}
		if (camNo.trim().length < 11) {
			return;
		}

		setSearching(true);
		try {
			const res = await api.get<SearchResponse>('/CAM/Edit/edit-insurance/search', {
				params: { appl_no: camNo.trim() },
			});
			const data = res.data;

			if (data.status === 'approved') {
				showAlert('CAM already final approved', { variant: "warning" });
				reset();
				return;
			}
			if (data.status === 'error') {
				showAlert(data.message || 'Error in query execution while checking CAM status', { variant: "error" });
				reset();
				return;
			}
			if (data.status === 'not_found' || !data.rows || data.rows.length === 0) {
				showAlert('Data Not Found!', { variant: "warning" });
				setRows([]);
				setLoaded(false);
				return;
			}

			setCustomerName(data.customer_name || '');
			setInsCompany(data.ins_company || '');
			setRows(data.rows);
			setCalculated(false);
			setLoaded(true);
		} catch (err) {
			console.error('Insurance search error:', err);
			showAlert('Error in query execution while checking CAM status', { variant: "error" });
		} finally {
			setSearching(false);
		}
	};

	const updateRow = (index: number, key: 'rate_premi' | 'prer_amt', value: number) => {
		setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [key]: value } : r)));
	};

	const handleRateBlur = (index: number) => {
		setRows((prev) => prev.map((r, i) => {
			if (i !== index) return r;
			let rate = r.rate_premi;
			if (Number.isNaN(rate)) rate = 0;
			if (rate > 100) rate = 100;
			if (rate < 0) rate = 0;
			return { ...r, rate_premi: rate };
		}));
	};

	const handleCalculate = () => {
		setRows((prev) => prev.map((r) => ({
			...r,
			prep_amt: Math.round(0.75 * r.prer_amt),
		})));
		setCalculated(true);
	};

	const handleSave = async () => {
		setSaving(true);
		try {
			const res = await api.post('/CAM/Edit/edit-insurance/save', { rows });
			if (res.data.success) {
				showAlert(res.data.message || 'Data has been updated!', { variant: "success" });
				reset();
			} else {
				showAlert(res.data.message || 'Save failed.', { variant: "error" });
			}
		} catch (err) {
			console.error('Insurance save error:', err);
			showAlert('Save failed. Please try again.', { variant: "error" });
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className="min-h-screen bg-gradient-to-br from-[var(--app-surface)] to-[var(--app-surface-alt)] p-4 md:p-6">
			<div className="max-w-full mx-auto">
				<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-lg p-6">
					<h1 className="text-xl md:text-2xl font-bold text-[var(--app-text)] mb-6">Edit Insurance</h1>

					<table className="w-full mb-4">
						<tbody>
							<tr>
								<td className="py-1 text-sm text-[var(--app-text)] w-40">CAM No.</td>
								<td className="py-1">
									<div className="flex gap-2">
										<input
											type="text"
											value={camNo}
											onChange={(e) => setCamNo(e.target.value)}
											maxLength={15}
											className="px-3 py-2 border border-[var(--app-border)] rounded text-sm flex-1 bg-white text-slate-900"
										/>
										<button
											onClick={handleSearch}
											disabled={searching}
											className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white px-4 py-2 rounded text-sm font-medium"
										>
											{searching ? 'Searching…' : 'Search'}
										</button>
									</div>
								</td>
							</tr>
							<tr>
								<td className="py-1 text-sm text-[var(--app-text)]">Customer Name</td>
								<td className="py-1">
									<input
										type="text"
										value={customerName}
										readOnly
										className="w-full px-3 py-2 border border-[var(--app-border)] rounded text-sm bg-slate-100 text-slate-600 cursor-not-allowed"
									/>
								</td>
							</tr>
							<tr>
								<td className="py-1 text-sm text-[var(--app-text)]">Ins. Company</td>
								<td className="py-1">
									<input
										type="text"
										value={insCompany}
										readOnly
										className="w-full px-3 py-2 border border-[var(--app-border)] rounded text-sm bg-slate-100 text-slate-600 cursor-not-allowed"
									/>
								</td>
							</tr>
						</tbody>
					</table>

					{loaded && (
						<>
							<div className="overflow-x-auto border border-[var(--app-border)] rounded mb-4">
								<table className="w-full text-sm border-collapse">
									<thead>
										<tr className="bg-[var(--app-surface-alt)] text-[var(--app-text)] text-left">
											<th className="border border-[var(--app-border)] px-2 py-2">Year</th>
											<th className="border border-[var(--app-border)] px-2 py-2">Insurance Amount</th>
											<th className="border border-[var(--app-border)] px-2 py-2">Insurance Rate (%)</th>
											<th className="border border-[var(--app-border)] px-2 py-2">Premium Receive</th>
											<th className="border border-[var(--app-border)] px-2 py-2">Premium Payment</th>
										</tr>
									</thead>
									<tbody>
										{rows.map((row, idx) => (
											<tr key={`${row.year_no}-${idx}`} className="odd:bg-[var(--app-surface)]">
												<td className="border border-[var(--app-border)] px-2 py-1 text-center">{row.year_no}</td>
												<td className="border border-[var(--app-border)] px-2 py-1 text-right">{fmt(row.ins_amt)}</td>
												<td className="border border-[var(--app-border)] px-1 py-1">
													<input
														type="number"
														min={0}
														max={100}
														step="0.01"
														value={row.rate_premi}
														onChange={(e) => updateRow(idx, 'rate_premi', Number(e.target.value))}
														onBlur={() => handleRateBlur(idx)}
														className="w-full px-2 py-1 border border-[var(--app-border)] rounded text-right text-sm bg-white text-slate-900 [color-scheme:light]"
													/>
												</td>
												<td className="border border-[var(--app-border)] px-1 py-1">
													<input
														type="number"
														min={0}
														step="0.01"
														value={row.prer_amt}
														onChange={(e) => updateRow(idx, 'prer_amt', Number(e.target.value))}
														className="w-full px-2 py-1 border border-[var(--app-border)] rounded text-right text-sm bg-white text-slate-900 [color-scheme:light]"
													/>
												</td>
												<td className="border border-[var(--app-border)] px-2 py-1 text-right">{fmt(row.prep_amt)}</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>

							<div className="flex justify-center gap-2">
								<button
									onClick={handleCalculate}
									className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-medium"
								>
									Calculate
								</button>
								<button
									onClick={handleSave}
									disabled={!calculated || saving}
									className="bg-green-600 hover:bg-green-700 disabled:bg-gray-500 disabled:text-gray-200 text-white px-4 py-2 rounded-lg text-sm font-medium"
								>
									{saving ? 'Saving…' : 'Save'}
								</button>
								<button
									onClick={reset}
									className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
								>
									Cancel
								</button>
							</div>
						</>
					)}
				</div>
			</div>
		</div>
	);
};

export default EditInsurancePage;