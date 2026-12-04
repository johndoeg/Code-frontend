import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from '@/shared/api/axiosInstance';
import { isImageFile } from '@/shared/constants/DefaultValue';
import AsOfDatePicker from '@/shared/components/AsOfDatePickerComponent';
import { useOptions } from '@/shared/hooks/useOptions';
import { alertFillField, showAlert, showConfirm } from '@/helpers/AlertDialog';
import { useAuth } from '@/shared/contexts/AuthContext';

type Mode = "AddCF" | "Edit" | "View";
type Tab = "main" | "tax" | "bank" | "add" | "dev" | "doc" | "notes";

interface Opt { value: string; label: string; province?: string; }

interface FormOptions {
	dealer_types: Opt[];
	car_conditions: Opt[];
	branches: Opt[];
	showroom_cats: Opt[];
	npwp_details: Opt[];
	npwp_types: Opt[];
	provinces: Opt[];
	cities: Opt[];
	tax_types: Opt[];
	banks: Opt[];
	beneficiary_types: Opt[];
	resident_statuses: Opt[];
	areas: Opt[];
	cmos: Opt[];
	brands: Opt[];
}

interface BankAccount {
	acc_no: string;
	acc_name: string;
	acc_bank: string;
	acc_bank_desc: string;
	acc_bank_branch: string;
	beneficiary_type: string;
	beneficiary_type_desc: string;
	resident_status: string;
	resident_status_desc: string;
	acc_type: string;
	is_default: boolean;
	last_update: string;
}

interface BankForm {
	acc_type: string;
	acc_name: string;
	acc_no: string;
	bank: string;
	bank_brch: string;
	beneficiary_type: string;
	resident_status: string;
	is_default: boolean;
}

interface AdditionalForm { bd_area: string; cmo: string; brand: string; }

interface DeviationItem { dev_cd: string; description: string; is_check: string; }
interface DeviationNotes {
	note1: string; note2: string; note3: string;
	note4: string; note5: string; janji: string;
}

interface DealerFile {
	id: number;
	aws_key: string;
	file_nm: string;
	file_ext: string;
	doc_type: string;
	ket: string;
	created_date: string;
	download_url: string;
}

interface DealerDocConfig { key: string; label: string; hasLainnya?: boolean; }

const OTHER_DOC_TYPE = "UploadLainnya";

const DEALER_DOCS: DealerDocConfig[] = [
	{ key: "KID", label: "Kartu Identitas Dealer" },
	{ key: "KTP", label: "KTP Contact Person" },
	{ key: "InternalMemo", label: "Internal Memo Permohonan Deviasi Kekurangan Dokumen Dealer" },
	{ key: "SuratKuasa", label: "Surat Kuasa dari Pemilik/ Direksi kepada Pejabat di Kartu ID Dealer" },
	{ key: "SIUP", label: "Surat Izin Usaha (SIUP) / Izin Usaha dari OSS" },
	{ key: "TDP", label: "Tanda Daftar Perusahaan (TDP) / Nomor Induk Berusaha ( NIB ) dari OSS" },
	{ key: "NPWP", label: "NPWP" },
	{ key: "BukuTabungan", label: "Buku Tabungan / Rekening Koran" },
	{ key: "SK", label: "SK. Domisili" },
	{ key: "Akta1", label: "Akta Halaman 1" },
	{ key: "Akta20", label: "Akta Pasal 20" },
	{ key: "SuratPengukuhan", label: "Surat Pengukuhan Pengusaha Kena Pajak" },
	{ key: "SuratPernyataan", label: "Surat Pernyataan Commission to Dealer termasuk PPN" },
	{ key: OTHER_DOC_TYPE, label: "Lainnya", hasLainnya: true },
];

interface MainForm {
	supp: string;
	status: string;
	supp_type: string;
	car_condition: string;
	name: string;
	nickname: string;
	address: string;
	city: string;
	zipcode: string;
	phone: string;
	fax: string;
	contact: string;
	idcard: string;
	exp_date: string;
	certain_per: string;
	position: string;
	addr_con: string;
	city_con: string;
	zipcode1: string;
	phone_con: string;
	email_addr: string;
	adm_name: string;
	bpkbstaf: string;
	branch_mgr: string;
	remark: string;
	branch_cd: string;
	showroom_cat: string;
	create_by: string;
	create_date: string;
	update_by: string;
	ca_lastupd: string;
}

interface TaxForm {
	npwp_no: string;
	npwp_detail: string;
	npwp_nm: string;
	npwp_addr: string;
	province: string;
	city: string;
	ppnsts: string;
	ppnstartdate: string;
	taxfree: string;
	taxfree2: string;
	pph: string;
	rate: string;
	dpp: string;
	kores_address: string;
	update_by: string;
	lastupdate: string;
	is_saved: boolean;
}

const defMain: MainForm = {
	supp: "", status: "1", supp_type: "", car_condition: "",
	name: "", nickname: "", address: "", city: "", zipcode: "",
	phone: "", fax: "", contact: "", idcard: "", exp_date: "0", certain_per: "",
	position: "", addr_con: "", city_con: "", zipcode1: "", phone_con: "",
	email_addr: "", adm_name: "", bpkbstaf: "", branch_mgr: "",
	remark: "", branch_cd: "", showroom_cat: "0",
	create_by: "", create_date: "", update_by: "", ca_lastupd: "",
};

const defTax: TaxForm = {
	npwp_no: "", npwp_detail: "", npwp_nm: "", npwp_addr: "",
	province: "", city: "", ppnsts: "", ppnstartdate: "",
	taxfree: "", taxfree2: "", pph: "2", rate: "2", dpp: "100",
	kores_address: "", update_by: "", lastupdate: "", is_saved: false,
};

const defBankForm: BankForm = {
	acc_type: "", acc_name: "", acc_no: "", bank: "",
	bank_brch: "", beneficiary_type: "", resident_status: "", is_default: false,
};

const defAdditional: AdditionalForm = { bd_area: "", cmo: "", brand: "" };

const defDevNotes: DeviationNotes = {
	note1: "", note2: "", note3: "", note4: "", note5: "", janji: "",
};

const inp =
	"w-full border border-[var(--app-border)] rounded-lg px-3 py-2 text-sm " +
	"bg-white text-slate-900 placeholder:text-slate-400 [color-scheme:light] " +
	"focus:ring-2 focus:ring-blue-500 focus:border-blue-500 " +
	"disabled:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-100 " +
	"disabled:text-slate-500 disabled:[-webkit-text-fill-color:theme(colors.slate.500)] transition-colors";

const sel = inp + " [&>option]:bg-white [&>option]:text-slate-900";

const btnPrimary =
	"px-4 py-2 text-sm rounded-lg font-medium transition-colors " +
	"bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-sm disabled:opacity-60";

const btnSecondary =
	"px-4 py-2 text-sm rounded-lg font-medium transition-colors " +
	"border border-[var(--app-border)] bg-[var(--app-card)] hover:bg-[var(--app-surface)] text-[var(--app-text)]";

const inpBare = inp.replace("w-full ", "");

const selBare = sel.replace("w-full ", "");

const W100 = "w-[133px] flex-none";

const W273 = "w-[273px] max-w-full";

const WIDE = "w-full max-w-md";

function Row({ label, children, labelWidth = "w-44" }: {
	label?: React.ReactNode; children?: React.ReactNode; labelWidth?: string;
}) {
	return (
		<div className="flex items-start gap-3">
			<label className={`${labelWidth} flex-shrink-0 pt-2 text-sm text-[var(--app-text)]`}>{label}</label>
			<div className="min-w-0 flex-1">{children}</div>
		</div>
	);
}

function Heading({ children }: { children: React.ReactNode }) {
	return (
		<h2 className="mb-4 border-b border-[var(--app-border)] pb-2 text-base font-bold text-[var(--app-text)]">
			{children}
		</h2>
	);
}

const dateFieldClass =
	"text-[var(--app-text)] [&_label]:!text-[var(--app-text)] [&_input]:!bg-white " +
	"[&_input]:!text-slate-900 [&_input]:![color-scheme:light] [&_input]:!w-full";

const parseDateString = (val: string): Date | null => {
	const raw = String(val ?? "").trim();
	if (!raw) return null;
	const dmy = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(raw);
	const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
	let year: number, month: number, day: number;
	if (dmy) {
		day = Number(dmy[1]); month = Number(dmy[2]); year = Number(dmy[3]);
	} else if (iso) {
		year = Number(iso[1]); month = Number(iso[2]); day = Number(iso[3]);
	} else {
		return null;
	}
	const d = new Date(year, month - 1, day);
	if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return null;
	return d;
};

const toDmy = (d: Date): string =>
	`${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;

function DateField({ value, onChange, disabled, minDate, className = "" }: {
	value: string; onChange: (v: string) => void;
	disabled?: boolean; minDate?: Date; className?: string;
}) {
	if (disabled) {
		return (
			<input className={`${className ? inpBare : inp} ${className}`} disabled readOnly
				placeholder="dd-mm-yyyy" value={value} />
		);
	}
	return (
		<div className={`${dateFieldClass} ${className}`}>
			<AsOfDatePicker
				label=""
				format="DD-MM-YYYY"
				placeholder="dd-mm-yyyy"
				value={parseDateString(value)}
				onChange={(d: Date | null) => onChange(d ? toDmy(d) : "")}
				minDate={minDate}
			/>
		</div>
	);
}

interface FilePreviewState {
	open: boolean;
	name: string;
	url: string;
	fileId?: number;
}

const FILE_PREVIEW_CLOSED: FilePreviewState = { open: false, name: "", url: "" };

const FILE_ACTION_BTN =
	"inline-flex items-center gap-1.5 rounded-md border border-blue-300 bg-blue-50 " +
	"px-2.5 py-1 text-xs font-medium text-blue-700 transition-colors " +
	"hover:border-blue-400 hover:bg-blue-100 disabled:opacity-50";

function EyeIcon() {
	return (
		<svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
			<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
				d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
			<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
				d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
		</svg>
	);
}

function DownloadIcon() {
	return (
		<svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
			<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
				d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4 4m0 0l-4-4m4 4V4" />
		</svg>
	);
}

function FileAlertModal({ message, onClose }: { message: string; onClose: () => void }) {
	useEffect(() => {
		if (!message) return;
		const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [message, onClose]);

	if (!message) return null;

	return (
		<div onClick={onClose} className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4">
			<div onClick={e => e.stopPropagation()}
				className="w-full max-w-sm rounded-2xl bg-[var(--app-card)] p-6 text-center text-[var(--app-text)] shadow-2xl">
				<svg className="mx-auto mb-3 h-10 w-10 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
						d="M12 9v3.75m0 3.5h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
				</svg>
				<p className="text-sm font-medium">{message}</p>
				<button type="button" onClick={onClose}
					className="mt-5 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700">
					Close
				</button>
			</div>
		</div>
	);
}

function FilePreviewModal({ state, onClose, onDownload }: {
	state: FilePreviewState;
	onClose: () => void;
	onDownload?: () => void;
}) {
	const [imgError, setImgError] = useState(false);

	useEffect(() => { setImgError(false); }, [state.url]);

	if (!state.open) return null;

	const cleanName = state.name.split("?")[0];
	const isImage = isImageFile(cleanName);
	const isPdf = cleanName.split(".").pop()?.toLowerCase() === "pdf";

	return (
		<div
			onClick={onClose}
			className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
		>
			<div
				onClick={e => e.stopPropagation()}
				className="flex h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-[var(--app-card)] text-[var(--app-text)] shadow-2xl"
			>
				<div className="flex items-center justify-between border-b border-[var(--app-border)] px-4 py-3">
					<span className="truncate text-sm font-semibold text-[var(--app-text)]">{state.name}</span>
					<div className="flex flex-shrink-0 items-center gap-3">
						{onDownload && (
							<button type="button" onClick={onDownload} title="Download file" className={FILE_ACTION_BTN}>
								<DownloadIcon />
								Download
							</button>
						)}
						<a href={state.url} target="_blank" rel="noreferrer" title="Open in new tab"
							className="text-[var(--app-text)] transition-colors hover:text-blue-600">
							<svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
									d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
							</svg>
						</a>
						<button onClick={onClose} className="text-lg leading-none text-[var(--app-text)] hover:opacity-70">
							✕
						</button>
					</div>
				</div>

				<div className="flex-1 overflow-hidden p-5">
					{isImage && !imgError ? (
						<img
							src={state.url}
							alt={state.name}
							className="h-full w-full object-contain"
							onError={() => setImgError(true)}
						/>
					) : isPdf ? (
						<iframe title={state.name} src={state.url} className="h-full w-full border-0" />
					) : (
						<div className="flex h-full flex-col items-center justify-center text-center">
							<p className="mb-3 text-sm text-[var(--app-text)]">
								{imgError ? "Failed to load image." : "Preview not available for this file type."}
							</p>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}

type SaveResult = string | null;

const snapKey = (value: unknown): string => JSON.stringify(value);

const apiError = (e: any, fallback: string): string =>
	e?.response?.data?.message || fallback;

const DIGITS = new Set<keyof MainForm>(["zipcode", "zipcode1", "phone", "fax", "phone_con"]);

const todayDmy = () => toDmy(new Date());

const thCls = "border border-[var(--app-border)] px-2 py-2 text-center text-xs font-semibold text-[var(--app-text)]";

const tdCls = "border border-[var(--app-border)] px-2 py-1.5 text-center text-sm text-[var(--app-text)]";

interface SupplierEntryPageProps {
	suppId?: string;
	mode?: Mode;
	akses?: string;
	onClose?: () => void;
}

const SupplierEntryPage: React.FC<SupplierEntryPageProps> = ({ suppId, mode: modeProp, akses: aksesProp, onClose }) => {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const { user } = useAuth();
	const accessLevel = String((user as any)?.accesslevel ?? "").trim().toUpperCase();

	const mode0 = (modeProp ?? (searchParams.get("id") || "View")) as Mode;
	const supp0 = suppId ?? (searchParams.get("supp") || "");
	const akses0 = aksesProp ?? (searchParams.get("akses") || "0");

	const goBack = () => { if (onClose) onClose(); else navigate("/supplier"); };

	const [mode, setMode] = useState<Mode>(mode0);
	const [currentSup, setCurrentSup] = useState(mode0 === "AddCF" ? "" : supp0);
	const [activeTab, setActiveTab] = useState<Tab>("main");
	const { data: optionsData, isError: optionsFailed } =
		useOptions<FormOptions>("/MasterData/dealer/options");
	const options = optionsData ?? null;
	const [loading, setLoading] = useState(false);

	const [main, setMain] = useState<MainForm>({ ...defMain });
	const [tax, setTax] = useState<TaxForm>(defTax);

	const [disbAccounts, setDisbAccounts] = useState<BankAccount[]>([]);
	const [commAccounts, setCommAccounts] = useState<BankAccount[]>([]);
	const [bankForm, setBankForm] = useState<BankForm>(defBankForm);
	const [bankEdit, setBankEdit] = useState<{ acc_no: string; acc_type: string } | null>(null);
	const [bankLastUpdate, setBankLastUpdate] = useState("");

	const [additional, setAdditional] = useState<AdditionalForm>(defAdditional);

	const [deviItems, setDeviItems] = useState<DeviationItem[]>([]);
	const [devNotes, setDevNotes] = useState<DeviationNotes>(defDevNotes);

	const [docFiles, setDocFiles] = useState<Record<string, DealerFile[]>>({});
	const [docLainnya, setDocLainnya] = useState("");
	const [uploading, setUploading] = useState<string | null>(null);
	const [docErrors, setDocErrors] = useState<Record<string, string>>({});
	const [filePreview, setFilePreview] = useState<FilePreviewState>(FILE_PREVIEW_CLOSED);
	const [fileAlert, setFileAlert] = useState<string>("");
	const [downloading, setDownloading] = useState<number | null>(null);

	const [notes, setNotes] = useState("");
	const [notesSaved, setNotesSaved] = useState("");

	const [saving, setSaving] = useState<Partial<Record<Tab, boolean>>>({});
	const [snap, setSnap] = useState<Partial<Record<Tab, string>>>({ bank: snapKey(defBankForm) });
	const loadedTabs = useRef<Set<Tab>>(new Set());

	const canEdit = mode !== "View" && (mode === "AddCF" || akses0 === "9");
	const notesCanEdit = mode !== "View" && accessLevel !== "CMO";
	const mainSaved = currentSup !== "";
	const showCarCondition = !["AC", "KR"].includes(main.supp_type);
	const taxLocked = tax.is_saved && tax.pph !== "";
	const carValue = showCarCondition
		? (main.car_condition || options?.car_conditions[0]?.value || "")
		: "";

	const citiesForProvince = (options?.cities ?? []).filter(
		c => !tax.province || c.province === tax.province
	);

	const tabs: { id: Tab; label: string; disabled: boolean }[] = [
		{ id: "main", label: "Main", disabled: false },
		{ id: "tax", label: "Tax", disabled: !mainSaved },
		{ id: "bank", label: "Bank Account", disabled: !mainSaved },
		{ id: "add", label: "Additional", disabled: !mainSaved },
		{ id: "dev", label: "Deviation", disabled: !mainSaved },
		{ id: "doc", label: "Document Dealer", disabled: !mainSaved },
		{ id: "notes", label: "Additional Notes", disabled: !mainSaved },
	];

	const notify = (text: string, ok = false) =>
		showAlert(text, { variant: ok ? "success" : "error", align: text.includes("\n") ? "left" : "center" });

	useEffect(() => {
		if (optionsFailed) notify("Failed to load form options.");
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [optionsFailed]);

	const markSaved = useCallback((tab: Tab, value: unknown) => {
		setSnap(s => ({ ...s, [tab]: snapKey(value) }));
	}, []);

	const loadMain = useCallback(async (id: string) => {
		const r = await api.get(`/MasterData/dealer/${id}`);
		const next: MainForm = { ...defMain, ...r.data };
		setMain(next);
		markSaved("main", next);
	}, [markSaved]);

	useEffect(() => {
		if (mode0 === "AddCF" || !supp0) {
			api.get("/MasterData/dealer/next-id")
				.then(r => {
					const next: MainForm = {
						...defMain,
						supp: r.data?.supp || "",
						create_by: r.data?.username || "",
					};
					setMain(next);
					markSaved("main", next);
				})
				.catch(() => undefined);
			return;
		}
		setLoading(true);
		loadMain(supp0)
			.catch((e: any) => notify(e?.response?.data?.error || "Failed to load dealer data."))
			.finally(() => setLoading(false));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const loadTax = useCallback(async (): Promise<boolean> => {
		if (!currentSup) return false;
		try {
			const r = await api.get(`/MasterData/dealer/${currentSup}/tax`);
			const next: TaxForm = { ...defTax, ...r.data };
			setTax(next);
			markSaved("tax", next);
			return true;
		} catch {
			notify("Failed to load tax data.");
			return false;
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [currentSup, markSaved]);

	const loadBankAccounts = useCallback(async () => {
		if (!currentSup) return;
		try {
			const r = await api.get(`/MasterData/dealer/${currentSup}/bank-accounts`);
			setDisbAccounts(r.data.disbursement || []);
			setCommAccounts(r.data.commission || []);
		} catch {
			notify("Failed to load bank accounts.");
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [currentSup]);

	const loadAdditional = useCallback(async (): Promise<boolean> => {
		if (!currentSup) return false;
		try {
			const r = await api.get(`/MasterData/dealer/${currentSup}/additional`);
			const next: AdditionalForm = { ...defAdditional, ...r.data };
			setAdditional(next);
			markSaved("add", next);
			return true;
		} catch {
			notify("Failed to load additional info.");
			return false;
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [currentSup, markSaved]);

	const loadDeviation = useCallback(async (): Promise<boolean> => {
		if (!currentSup) return false;
		try {
			const r = await api.get(`/MasterData/dealer/${currentSup}/deviation`);
			const next: DeviationNotes = { ...defDevNotes, ...(r.data.notes || {}) };
			setDeviItems(r.data.items || []);
			setDevNotes(next);
			markSaved("dev", next);
			return true;
		} catch {
			notify("Failed to load deviation data.");
			return false;
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [currentSup, markSaved]);

	const loadDocFiles = useCallback(async (): Promise<boolean> => {
		if (!currentSup) return false;
		try {
			const r = await api.get(`/MasterData/dealer/${currentSup}/files`);
			setDocFiles(r.data.files || {});
			setDocLainnya(r.data.lainnya || "");
			return true;
		} catch {
			notify("Failed to load documents.");
			return false;
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [currentSup]);

	const loadNotes = useCallback(async (): Promise<boolean> => {
		if (!currentSup) return false;
		try {
			const r = await api.get(`/MasterData/dealer/${currentSup}/notes`);
			const next: string = r.data.notes || "";
			setNotes(next);
			setNotesSaved(next);
			markSaved("notes", next);
			return true;
		} catch {
			notify("Failed to load notes.");
			return false;
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [currentSup, markSaved]);

	useEffect(() => {
		if (!currentSup) return;
		if (activeTab === "bank") {
			loadBankAccounts();
			return;
		}
		const loaders: Partial<Record<Tab, () => Promise<boolean>>> = {
			tax: loadTax, add: loadAdditional, dev: loadDeviation, doc: loadDocFiles, notes: loadNotes,
		};
		const load = loaders[activeTab];
		if (!load || loadedTabs.current.has(activeTab)) return;
		loadedTabs.current.add(activeTab);
		load().then(ok => { if (!ok) loadedTabs.current.delete(activeTab); });
	}, [activeTab, currentSup,
		loadBankAccounts, loadTax, loadAdditional, loadDeviation, loadDocFiles, loadNotes]);

	const onMain = (field: keyof MainForm, raw: string) => {
		const val = DIGITS.has(field) ? raw.replace(/\D/g, "") : raw;
		setMain(f => {
			const next = { ...f, [field]: val };
			if (field === "supp_type" && ["AC", "KR"].includes(val)) next.car_condition = "";
			if (field === "exp_date" && val === "0") next.certain_per = "";
			return next;
		});
	};

	const saveMainData = async (): Promise<{ err: SaveResult; supp?: string }> => {
		if (!main.status || !main.supp_type || !main.name.trim() || !main.nickname.trim() || !main.address.trim()) {
			return { err: "FILL" };
		}
		const payload = { ...main, car_condition: carValue };
		try {
			const r = mode === "AddCF"
				? await api.post("/MasterData/dealer", payload)
				: await api.put(`/MasterData/dealer/${currentSup}`, payload);
			if (r.data.success) return { err: null, supp: r.data.supp || currentSup };
			return { err: r.data.message || "Failed" };
		} catch (e) {
			return { err: apiError(e, "Failed") };
		}
	};

	const handleSaveMain = async () => {
		setSaving(s => ({ ...s, main: true }));
		const { err, supp } = await saveMainData();
		if (err) {
			setSaving(s => ({ ...s, main: false }));
			if (err === "FILL") alertFillField(); else notify(err);
			return;
		}
		const id = supp || currentSup;
		try {
			await loadMain(id);
		} catch {
			notify("Failed to load dealer data.");
		}
		if (mode === "AddCF") {
			setCurrentSup(id);
			setMode("Edit");
			loadedTabs.current.clear();
			if (!onClose) navigate(`/supplier-entry?id=Edit&supp=${id}&akses=${akses0}`, { replace: true });
		}
		setSaving(s => ({ ...s, main: false }));
		notify("Successful", true);
	};

	const saveTaxData = async (): Promise<SaveResult> => {
		try {
			const r = await api.post(`/MasterData/dealer/${currentSup}/tax`, tax);
			if (!r.data.success) return r.data.message || "Failed";
			const rg = await api.get(`/MasterData/dealer/${currentSup}/tax`);
			const next: TaxForm = { ...defTax, ...rg.data };
			setTax(next);
			markSaved("tax", next);
			return null;
		} catch (e) {
			return apiError(e, "Failed");
		}
	};

	const handleSaveTax = async () => {
		setSaving(s => ({ ...s, tax: true }));
		const err = await saveTaxData();
		setSaving(s => ({ ...s, tax: false }));
		notify(err || "Successful", !err);
	};

	const onPpnSts = (val: string) =>
		setTax(t => ({ ...t, ppnsts: val, ppnstartdate: val === "1" ? todayDmy() : "" }));

	const onTaxProvince = (val: string) =>
		setTax(t => ({ ...t, province: val, city: "" }));

	const bankErrors = (): string[] => {
		const errs: string[] = [];
		if (!bankForm.acc_type) errs.push("Account Type must not empty");
		if (!bankForm.acc_name.trim()) errs.push("Name must not empty");
		if (!bankForm.bank) errs.push("Bank must not empty");
		if (!bankForm.bank_brch.trim()) errs.push("Bank Branch Name must not empty");
		if (!bankForm.beneficiary_type) errs.push("Beneficiary Type Name must not empty");
		if (!bankForm.resident_status) errs.push("Resident Status Name must not empty");
		return errs;
	};

	const resetBankForm = () => {
		setBankForm(defBankForm);
		setBankEdit(null);
		setBankLastUpdate("");
		markSaved("bank", defBankForm);
	};

	const handleBankSave = async () => {
		const errs = bankErrors();
		if (errs.length) {
			notify(errs.join("\n"));
			return;
		}
		setSaving(s => ({ ...s, bank: true }));
		try {
			const r = bankEdit
				? await api.put(
					`/MasterData/dealer/${currentSup}/bank-accounts/${bankEdit.acc_type}/${encodeURIComponent(bankEdit.acc_no)}`,
					bankForm,
				)
				: await api.post(`/MasterData/dealer/${currentSup}/bank-accounts`, bankForm);
			if (!r.data?.success) {
				notify(r.data?.message || "Failed");
				return;
			}
			resetBankForm();
			await loadBankAccounts();
			notify("Successful", true);
		} catch (e) {
			notify(apiError(e, "Failed"));
		} finally {
			setSaving(s => ({ ...s, bank: false }));
		}
	};

	const handleBankEdit = (row: BankAccount) => {
		const form: BankForm = {
			acc_type: row.acc_type,
			acc_name: row.acc_name,
			acc_no: row.acc_no,
			bank: row.acc_bank,
			bank_brch: row.acc_bank_branch,
			beneficiary_type: row.beneficiary_type,
			resident_status: row.resident_status,
			is_default: row.is_default,
		};
		setBankEdit({ acc_no: row.acc_no, acc_type: row.acc_type });
		setBankForm(form);
		setBankLastUpdate(row.last_update);
		markSaved("bank", form);
	};

	const handleBankDelete = async (row: BankAccount) => {
		if (!(await showConfirm("Are you sure to delete this record?", { title: "Delete Account", okText: "Delete" }))) return;
		try {
			await api.delete(
				`/MasterData/dealer/${currentSup}/bank-accounts/${row.acc_type}/${encodeURIComponent(row.acc_no)}`,
			);
			if (bankEdit && bankEdit.acc_no === row.acc_no && bankEdit.acc_type === row.acc_type) resetBankForm();
			await loadBankAccounts();
			notify("Successful", true);
		} catch (e) {
			notify(apiError(e, "Failed"));
		}
	};

	const handleBankCancel = () => {
		if (bankEdit) resetBankForm(); else goBack();
	};

	const handleSaveAdditional = async () => {
		setSaving(s => ({ ...s, add: true }));
		try {
			const r = await api.post(`/MasterData/dealer/${currentSup}/additional`, additional);
			if (!r.data.success) {
				notify(r.data.message || "Failed");
				return;
			}
			markSaved("add", additional);
			notify("Successful", true);
		} catch (e) {
			notify(apiError(e, "Failed"));
		} finally {
			setSaving(s => ({ ...s, add: false }));
		}
	};

	const handleToggleDeviation = async (dev_cd: string, checked: boolean) => {
		const prev = deviItems;
		setDeviItems(items =>
			items.map(i => i.dev_cd === dev_cd ? { ...i, is_check: checked ? "1" : "0" } : i)
		);
		try {
			const r = await api.put(
				`/MasterData/dealer/${currentSup}/deviation/${encodeURIComponent(dev_cd)}`,
				{ is_check: checked },
			);
			if (!r.data?.success) throw new Error(r.data?.message || "Failed");
		} catch (e: any) {
			setDeviItems(prev);
			notify(e?.response?.data?.message || e?.message || "Failed");
		}
	};

	const handleSaveDevNotes = async () => {
		setSaving(s => ({ ...s, dev: true }));
		try {
			const r = await api.post(`/MasterData/dealer/${currentSup}/deviation/notes`, devNotes);
			if (!r.data.success) {
				notify(r.data.message || "Failed");
				return;
			}
			markSaved("dev", devNotes);
			notify("Successful", true);
		} catch (e) {
			notify(apiError(e, "Failed"));
		} finally {
			setSaving(s => ({ ...s, dev: false }));
		}
	};

	const setDocError = (docType: string, message: string) =>
		setDocErrors(e => ({ ...e, [docType]: message }));

	const handleFileUpload = async (docType: string, fileList: FileList) => {
		if (!fileList.length) return;
		setUploading(docType);
		setDocError(docType, "");
		const fd = new FormData();
		Array.from(fileList).forEach(f => fd.append("file", f));
		if (docType === OTHER_DOC_TYPE && docLainnya) fd.append("lainnya", docLainnya);
		try {
			const r = await api.post(
				`/MasterData/dealer/${currentSup}/files/${docType}`,
				fd,
				{ headers: { "Content-Type": "multipart/form-data" } },
			);
			if (r.data.success) await loadDocFiles();
			else setDocError(docType, r.data.message || "Upload failed.");
		} catch (e: any) {
			setDocError(docType, e?.response?.data?.message || "Upload failed. Please try again.");
		} finally {
			setUploading(null);
		}
	};

	const handleFileDelete = async (fileId: number) => {
		if (!(await showConfirm("Are you sure to delete this record?", { title: "Delete File", okText: "Delete" }))) return;
		try {
			await api.delete(`/MasterData/dealer/${currentSup}/files/${fileId}`);
			await loadDocFiles();
		} catch (e) {
			notify(apiError(e, "Failed"));
		}
	};

	const handleFilePreview = (f: DealerFile) => {
		if (!f.download_url) {
			setFileAlert("No data found for this file.");
			return;
		}
		setFilePreview({
			open: true,
			fileId: f.id,
			name: `${f.file_nm}${f.file_ext ? `.${f.file_ext}` : ""}`,
			url: f.download_url,
		});
	};

	const triggerDownload = (url: string) => {
		const frame = document.createElement("iframe");
		frame.style.display = "none";
		frame.src = url;
		document.body.appendChild(frame);
		window.setTimeout(() => frame.remove(), 60000);
	};

	const downloadFileById = async (fileId?: number) => {
		if (!fileId || !currentSup) {
			setFileAlert("No data found for this file.");
			return;
		}
		setDownloading(fileId);
		try {
			const r = await api.get(
				`/MasterData/dealer/${currentSup}/files/${fileId}/download`,
				{ params: { mode: "attachment" } },
			);
			if (!r.data?.url) {
				setFileAlert("No data found for this file.");
				return;
			}
			triggerDownload(r.data.url);
		} catch (e: any) {
			setFileAlert(e?.response?.data?.error || "No data found for this file.");
		} finally {
			setDownloading(null);
		}
	};

	const handleSaveNotes = async () => {
		setSaving(s => ({ ...s, notes: true }));
		try {
			const r = await api.post(`/MasterData/dealer/${currentSup}/notes`, { notes });
			if (!r.data.success) {
				notify(r.data.message || "Failed");
				return;
			}
			const saved: string = r.data.notes ?? notes;
			setNotes(saved);
			setNotesSaved(saved);
			markSaved("notes", saved);
			notify("Successful", true);
		} catch (e) {
			notify(apiError(e, "Failed"));
		} finally {
			setSaving(s => ({ ...s, notes: false }));
		}
	};

	const isDirty = (tab: Tab, value: unknown) =>
		snap[tab] !== undefined && snap[tab] !== snapKey(value);

	const trackChanges = canEdit && mode !== "AddCF" && mainSaved;

	const dirtyTabs: Tab[] = trackChanges
		? ([
			isDirty("main", main) && "main",
			!taxLocked && isDirty("tax", tax) && "tax",
			isDirty("bank", bankForm) && "bank",
			isDirty("add", additional) && "add",
			isDirty("dev", devNotes) && "dev",
			notesCanEdit && isDirty("notes", notes) && "notes",
		].filter(Boolean) as Tab[])
		: [];

	const cancelBtn = (label = "Cancel") => (
		<button type="button" onClick={goBack} className={btnSecondary}>{label}</button>
	);

	if (!options || loading) {
		return (
			<div className="min-h-screen bg-gradient-to-br from-[var(--app-surface)] to-[var(--app-surface-alt)]
                      flex items-center justify-center">
				<div className="flex items-center gap-3 text-[var(--app-text)]">
					<svg className="animate-spin w-5 h-5 text-blue-500" fill="none"
						viewBox="0 0 24 24">
						<circle className="opacity-25" cx="12" cy="12" r="10"
							stroke="currentColor" strokeWidth="4" />
						<path className="opacity-75" fill="currentColor"
							d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
					</svg>
					Loading…
				</div>
			</div>
		);
	}

	const BankTable = ({ rows, title }: { rows: BankAccount[]; title: string }) => (
		<div className="mb-6">
			<p className="mb-2 text-sm font-semibold text-[var(--app-text)]">{title}</p>
			<div className="overflow-x-auto">
				<table className="w-full border-collapse">
					<thead className="bg-[var(--app-surface)]">
						<tr>
							{canEdit && <th className={`${thCls} w-[87px]`}>Option</th>}
							<th className={`${thCls} w-[115px]`}>Account Name</th>
							<th className={`${thCls} w-[112px]`}>Account No.</th>
							<th className={`${thCls} w-[133px]`}>Bank Name</th>
							<th className={`${thCls} w-[127px]`}>Bank Branch</th>
							<th className={`${thCls} w-[180px]`}>Beneficiary Type</th>
							<th className={`${thCls} w-[87px]`}>Resident Status</th>
							<th className={`${thCls} w-[87px]`}>Last Update</th>
							<th className={`${thCls} w-[110px]`}>Set Default</th>
						</tr>
					</thead>
					<tbody>
						{rows.length === 0 ? (
							<tr>
								<td colSpan={canEdit ? 9 : 8} className={`${tdCls} py-4 text-red-600`}>Data Not Found..</td>
							</tr>
						) : rows.map(r => {
							const editingThis = bankEdit?.acc_no === r.acc_no && bankEdit?.acc_type === r.acc_type;
							return (
								<tr key={`${r.acc_type}-${r.acc_no}`} className={`align-top ${editingThis ? "bg-blue-50/60" : ""}`}>
									{canEdit && (
										<td className={tdCls}>
											<div className="flex items-center justify-center gap-2">
												<button type="button" title="Edit" onClick={() => handleBankEdit(r)}
													className="text-blue-600 hover:text-blue-800">
													<svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
														<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
															d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
													</svg>
												</button>
												<button type="button" title="Delete" onClick={() => handleBankDelete(r)}
													className="text-red-600 hover:text-red-800">
													<svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
														<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
															d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
													</svg>
												</button>
											</div>
										</td>
									)}
									<td className={tdCls}>{r.acc_name}</td>
									<td className={tdCls}>{r.acc_no}</td>
									<td className={tdCls}>{r.acc_bank_desc}</td>
									<td className={tdCls}>{r.acc_bank_branch}</td>
									<td className={tdCls}>{r.beneficiary_type_desc}</td>
									<td className={tdCls}>{r.resident_status_desc}</td>
									<td className={tdCls}>{r.last_update}</td>
									<td className={tdCls}>{r.is_default ? "✔" : "➖"}</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</div>
	);

	const fileChooser = (docKey: string) => {
		const isUpl = uploading === docKey;
		return (
			<label className={[
				"inline-flex items-center gap-1.5 cursor-pointer rounded-lg",
				"border border-dashed border-blue-300 bg-blue-50 hover:bg-blue-100",
				"px-3 py-1.5 text-xs text-blue-700 transition-colors",
				isUpl ? "opacity-60 cursor-not-allowed" : "",
			].join(" ")}>
				<svg className={`w-4 h-4 ${isUpl ? "animate-spin" : ""}`}
					fill="none" viewBox="0 0 24 24" stroke="currentColor">
					{isUpl
						? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
							d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
						: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
							d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />}
				</svg>
				{isUpl ? "Uploading…" : "Choose Files"}
				<input type="file" multiple className="hidden"
					disabled={isUpl}
					onChange={e => {
						if (e.target.files?.length) {
							handleFileUpload(docKey, e.target.files);
							e.target.value = "";
						}
					}} />
			</label>
		);
	};

	const isEditingBank = bankEdit !== null;

	return (
		<div className="min-h-screen bg-gradient-to-br from-[var(--app-surface)] to-[var(--app-surface-alt)] p-4 md:p-6">
			<FilePreviewModal
				state={filePreview}
				onClose={() => setFilePreview(FILE_PREVIEW_CLOSED)}
				onDownload={() => downloadFileById(filePreview.fileId)}
			/>
			<FileAlertModal message={fileAlert} onClose={() => setFileAlert("")} />
			<div className="mx-auto max-w-7xl">

				<div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
					<h1 className="text-xl font-bold text-[var(--app-text)]">
						{mode === "AddCF" ? "Add New Dealer" : `Dealer — ${currentSup}`}
					</h1>
					<button onClick={goBack} className={btnSecondary}>
						← Back to List
					</button>
				</div>

				<div className="rounded-2xl bg-[var(--app-card)] text-[var(--app-text)] shadow-lg overflow-hidden">

					<div className="flex border-b border-[var(--app-border)] bg-[var(--app-surface)] overflow-x-auto">
						{tabs.map(t => (
							<button
								key={t.id}
								disabled={t.disabled}
								onClick={() => !t.disabled && setActiveTab(t.id)}
								className={[
									"px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors",
									activeTab === t.id
										? "border-b-2 border-blue-600 text-blue-700 bg-[var(--app-card)]"
										: t.disabled
											? "text-[var(--app-text)] opacity-40 cursor-not-allowed"
											: "text-[var(--app-text)] hover:opacity-70 hover:bg-[var(--app-card)]",
								].join(" ")}
							>
								{t.label}
								{dirtyTabs.includes(t.id) && (
									<span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-amber-500 align-middle" title="Unsaved changes" />
								)}
							</button>
						))}
					</div>

					<div className="p-6">

						{activeTab === "main" && (
							<div className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-3">
								<div className="space-y-3">
									<Heading>Main</Heading>

									<Row label="Dealer ID *">
										<input className={`${inpBare} ${W100}`} disabled readOnly value={main.supp}
											placeholder={mode === "AddCF" ? "Auto" : ""} />
									</Row>

									<Row label="Status *">
										<select className={`${selBare} ${W100}`} disabled={!canEdit}
											value={main.status}
											onChange={e => onMain("status", e.target.value)}>
											<option value="">Select</option>
											<option value="0">Inactive</option>
											<option value="1">Active</option>
										</select>
									</Row>

									<Row label="Dealer Type *">
										<select className={`${selBare} ${W273}`} disabled={!canEdit}
											value={main.supp_type}
											onChange={e => onMain("supp_type", e.target.value)}>
											<option value="">Select</option>
											{options.dealer_types.map(o => (
												<option key={o.value} value={o.value}>{o.label}</option>
											))}
										</select>
									</Row>

									{showCarCondition && (
										<Row label="Car Condition">
											<select className={`${selBare} ${W273}`} disabled={!canEdit}
												value={carValue}
												onChange={e => onMain("car_condition", e.target.value)}>
												{options.car_conditions.map(o => (
													<option key={o.value} value={o.value}>{o.label}</option>
												))}
											</select>
										</Row>
									)}

									<Row label="Name *">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											value={main.name}
											onChange={e => onMain("name", e.target.value)} />
									</Row>

									<Row label="Nick Name *">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											value={main.nickname}
											onChange={e => onMain("nickname", e.target.value)} />
									</Row>

									<Row label="Address *">
										<textarea className={`${inpBare} ${WIDE} resize-none`} rows={3}
											disabled={!canEdit}
											value={main.address}
											onChange={e => onMain("address", e.target.value)} />
									</Row>

									<Row label="City">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											value={main.city}
											onChange={e => onMain("city", e.target.value)} />
									</Row>

									<Row label="Post Code">
										<input className={`${inpBare} w-20 flex-none`} disabled={!canEdit}
											maxLength={5} inputMode="numeric"
											value={main.zipcode}
											onChange={e => onMain("zipcode", e.target.value)} />
									</Row>

									<Row label="Phone">
										<input className={`${inpBare} ${W100}`} disabled={!canEdit}
											inputMode="numeric"
											value={main.phone}
											onChange={e => onMain("phone", e.target.value)} />
									</Row>

									<Row label="Fax">
										<input className={`${inpBare} ${W100}`} disabled={!canEdit}
											inputMode="numeric"
											value={main.fax}
											onChange={e => onMain("fax", e.target.value)} />
									</Row>

									<Row label="Contact Person">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											value={main.contact}
											onChange={e => onMain("contact", e.target.value)} />
									</Row>

									<Row label="ID Card">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											value={main.idcard}
											onChange={e => onMain("idcard", e.target.value)} />
									</Row>

									<Row label="ID Valid Date">
										<div className="flex items-center gap-5 pt-2">
											{[
												{ val: "0", label: "No Expire Date" },
												{ val: "1", label: "Certain Period" },
											].map(opt => (
												<label key={opt.val}
													className="flex items-center gap-1.5 text-sm text-[var(--app-text)] cursor-pointer">
													<input type="radio" name="exp_date"
														disabled={!canEdit}
														checked={main.exp_date === opt.val}
														onChange={() => onMain("exp_date", opt.val)} />
													{opt.label}
												</label>
											))}
										</div>
									</Row>

									{main.exp_date === "1" && (
										<Row>
											<DateField className={W100} disabled={!canEdit}
												value={main.certain_per}
												onChange={v => onMain("certain_per", v)} />
										</Row>
									)}

									<Row label="Occupation">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											value={main.position}
											onChange={e => onMain("position", e.target.value)} />
									</Row>

									<Row label="Address">
										<textarea className={`${inpBare} ${WIDE} resize-none`} rows={3}
											disabled={!canEdit}
											value={main.addr_con}
											onChange={e => onMain("addr_con", e.target.value)} />
									</Row>

									<Row label="City">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											value={main.city_con}
											onChange={e => onMain("city_con", e.target.value)} />
									</Row>

									<Row label="Post Code">
										<input className={`${inpBare} w-20 flex-none`} disabled={!canEdit}
											maxLength={5} inputMode="numeric"
											value={main.zipcode1}
											onChange={e => onMain("zipcode1", e.target.value)} />
									</Row>

									<Row label="Contact Person Phone">
										<input className={`${inpBare} ${W100}`} disabled={!canEdit}
											inputMode="numeric"
											value={main.phone_con}
											onChange={e => onMain("phone_con", e.target.value)} />
									</Row>

									<Row label="Email Address">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											value={main.email_addr}
											onChange={e => onMain("email_addr", e.target.value)} />
									</Row>

									<Row label="Adm. Name">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											value={main.adm_name}
											onChange={e => onMain("adm_name", e.target.value)} />
									</Row>

									<Row label="BPKB Staff">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											value={main.bpkbstaf}
											onChange={e => onMain("bpkbstaf", e.target.value)} />
									</Row>

									<Row label="Branch Manager">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											value={main.branch_mgr}
											onChange={e => onMain("branch_mgr", e.target.value)} />
									</Row>

									<Row>
										<div className="flex flex-wrap gap-3 pt-4">
											{canEdit && (
												<button onClick={handleSaveMain} disabled={saving.main} className={btnPrimary}>
													{saving.main ? "Saving…" : mode === "AddCF" ? "Save" : "Update"}
												</button>
											)}
											{cancelBtn()}
										</div>
									</Row>
								</div>

								<div className="space-y-3 lg:pt-[3.25rem]">
									<Row label="Remark" labelWidth="w-36">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											value={main.remark}
											onChange={e => onMain("remark", e.target.value)} />
									</Row>

									<Row label="Branch Name" labelWidth="w-36">
										<select className={`${selBare} ${W273}`} disabled={!canEdit}
											value={main.branch_cd}
											onChange={e => onMain("branch_cd", e.target.value)}>
											<option value="">Select</option>
											{options.branches.map(o => (
												<option key={o.value} value={o.value}>{o.label}</option>
											))}
										</select>
									</Row>

									<Row label="Showroom Category" labelWidth="w-36">
										<select className={`${selBare} ${W273}`} disabled={!canEdit}
											value={main.showroom_cat}
											onChange={e => onMain("showroom_cat", e.target.value)}>
											{options.showroom_cats.map(o => (
												<option key={o.value} value={o.value}>{o.label}</option>
											))}
										</select>
									</Row>

									<Row label="Create By" labelWidth="w-36">
										<input className={`${inpBare} ${W273}`} disabled readOnly value={main.create_by} />
									</Row>

									<Row label="Create Date" labelWidth="w-36">
										<input className={`${inpBare} ${W273}`} disabled readOnly value={main.create_date} />
									</Row>

									{main.ca_lastupd && (
										<>
											<Row label="Update By" labelWidth="w-36">
												<input className={`${inpBare} ${W273}`} disabled readOnly value={main.update_by} />
											</Row>
											<Row label="Last Update" labelWidth="w-36">
												<input className={`${inpBare} ${W273}`} disabled readOnly value={main.ca_lastupd} />
											</Row>
										</>
									)}
								</div>
							</div>
						)}

						{activeTab === "tax" && (
							<div className="max-w-4xl space-y-3">
								<Row label="NPWP Type" labelWidth="w-60">
									<select className={`${selBare} ${W100}`} disabled value="PT">
										<option value="">Select</option>
										<option value="00">No NPWP</option>
										{(options.npwp_types ?? []).map(o => (
											<option key={o.value} value={o.value}>{o.label}</option>
										))}
										{!(options.npwp_types ?? []).some(o => o.value === "PT") && (
											<option value="PT">PT</option>
										)}
									</select>
								</Row>

								<Row label="NPWP No." labelWidth="w-60">
									<div className="flex items-center gap-1 text-sm">
										{[
											{ len: 2, sep: "." },
											{ len: 3, sep: "." },
											{ len: 3, sep: "." },
											{ len: 1, sep: "-" },
											{ len: 3, sep: "." },
											{ len: 4, sep: "" },
										].reduce<React.ReactNode[]>((acc, seg, i, arr) => {
											const start = arr.slice(0, i).reduce((s, x) => s + x.len, 0);
											acc.push(
												<input
													key={i}
													className={`${inpBare} px-1 text-center`}
													style={{ width: `${seg.len * 12 + 20}px` }}
													maxLength={seg.len}
													inputMode="numeric"
													disabled={!canEdit || taxLocked}
													value={tax.npwp_no.slice(start, start + seg.len).trim()}
													onChange={e => {
														const v = e.target.value.replace(/\D/g, "").slice(0, seg.len);
														const full = tax.npwp_no.padEnd(16, " ");
														const next = full.slice(0, start) + v.padEnd(seg.len, " ") + full.slice(start + seg.len);
														setTax(t => ({ ...t, npwp_no: next.trimEnd() }));
													}}
												/>
											);
											if (seg.sep)
												acc.push(<span key={`s${i}`} className="text-[var(--app-text)] select-none">{seg.sep}</span>);
											return acc;
										}, [])}
									</div>
								</Row>

								<Row label="NPWP Detail" labelWidth="w-60">
									<select className={`${selBare} ${W273}`} disabled value={tax.npwp_detail}>
										<option value="">Select</option>
										{options.npwp_details.map(o => (
											<option key={o.value} value={o.value}>{o.label}</option>
										))}
									</select>
								</Row>

								<Row label="NPWP Name" labelWidth="w-60">
									<input className={`${inpBare} ${WIDE}`} disabled={!canEdit || taxLocked}
										value={tax.npwp_nm}
										onChange={e => setTax(t => ({ ...t, npwp_nm: e.target.value }))} />
								</Row>

								<Row label="NPWP Address" labelWidth="w-60">
									<textarea className={`${inpBare} ${WIDE} resize-none`} rows={3}
										disabled={!canEdit || taxLocked}
										value={tax.npwp_addr}
										onChange={e => setTax(t => ({ ...t, npwp_addr: e.target.value }))} />
								</Row>

								<Row label="NPWP Province" labelWidth="w-60">
									<select className={`${selBare} ${W273}`} disabled={!canEdit || taxLocked}
										value={tax.province} onChange={e => onTaxProvince(e.target.value)}>
										<option value="">Select</option>
										{options.provinces.map(o => (
											<option key={o.value} value={o.value}>{o.label}</option>
										))}
									</select>
								</Row>

								<Row label="NPWP City" labelWidth="w-60">
									<select className={`${selBare} ${W273}`} disabled={!canEdit || taxLocked}
										value={tax.city}
										onChange={e => setTax(t => ({ ...t, city: e.target.value }))}>
										<option value="">Select</option>
										{citiesForProvince.map(o => (
											<option key={o.value} value={o.value}>{o.label}</option>
										))}
									</select>
								</Row>

								<Row label="NPWP Start" labelWidth="w-60">
									<input className={`${inpBare} w-[60px] flex-none text-center`} disabled readOnly value="0" />
								</Row>

								<Row label="PPN Status" labelWidth="w-60">
									<select className={`${selBare} ${W273}`} disabled={!canEdit || taxLocked}
										value={tax.ppnsts} onChange={e => onPpnSts(e.target.value)}>
										<option value="">Select</option>
										<option value="1">PPN</option>
										<option value="0">Non PPN</option>
									</select>
								</Row>

								<Row label="PPN Start Date" labelWidth="w-60">
									<input className={`${inpBare} ${W100}`} disabled readOnly value={tax.ppnstartdate} />
								</Row>

								<Row label="Tax Free" labelWidth="w-60">
									<div className="flex flex-wrap items-center gap-2">
										<DateField className={W100} disabled={!canEdit || taxLocked}
											value={tax.taxfree}
											onChange={v => setTax(t => ({ ...t, taxfree: v, taxfree2: "" }))} />
										<span className="text-sm text-[var(--app-text)]">To</span>
										<DateField className={W100}
											disabled={!canEdit || taxLocked || !tax.taxfree}
											minDate={parseDateString(tax.taxfree) ?? undefined}
											value={tax.taxfree2}
											onChange={v => setTax(t => ({ ...t, taxfree2: v }))} />
									</div>
								</Row>

								<Row label="Tax Type" labelWidth="w-60">
									<select className={`${selBare} ${W273}`} disabled value={tax.pph}>
										<option value="">Select</option>
										{options.tax_types.map(o => (
											<option key={o.value} value={o.value}>{o.label}</option>
										))}
									</select>
								</Row>

								<Row label="Tax Rate" labelWidth="w-60">
									<div className="flex items-center gap-2">
										<select className={`${selBare} ${W100}`} disabled value={tax.rate}>
											<option value="">Select</option>
											<option value="1">Progressive</option>
											<option value="2">Flat</option>
										</select>
										<input className={`${inpBare} w-[60px] flex-none text-center`} disabled readOnly value="2" />
										<span className="text-sm text-[var(--app-text)]">%</span>
									</div>
								</Row>

								<Row label="DPP" labelWidth="w-60">
									<div className="flex items-center gap-2">
										<input className={`${inpBare} w-[60px] flex-none text-center`} disabled readOnly value={tax.dpp} />
										<span className="text-sm text-[var(--app-text)]">% x Bruto</span>
									</div>
								</Row>

								<Row labelWidth="w-60" label={<>Correspondence Address for<br />Withholding Tax Certificate Delivery</>}>
									<textarea className={`${inpBare} ${WIDE} resize-none`} rows={3}
										disabled={!canEdit || taxLocked}
										value={tax.kores_address}
										onChange={e => setTax(t => ({ ...t, kores_address: e.target.value }))} />
								</Row>

								{tax.update_by && tax.lastupdate && (
									<>
										<Row label="Update By" labelWidth="w-60">
											<input className={`${inpBare} ${W100}`} disabled readOnly value={tax.update_by} />
										</Row>
										<Row label="Update Date" labelWidth="w-60">
											<input className={`${inpBare} ${W100}`} disabled readOnly value={tax.lastupdate} />
										</Row>
									</>
								)}

								<Row labelWidth="w-60">
									<div className="flex flex-wrap gap-3 pt-4">
										{taxLocked ? cancelBtn("Back") : (
											<>
												{canEdit && (
													<button onClick={handleSaveTax} disabled={saving.tax} className={btnPrimary}>
														{saving.tax ? "Saving…" : tax.is_saved ? "Update" : "Save"}
													</button>
												)}
												{cancelBtn()}
											</>
										)}
									</div>
								</Row>
							</div>
						)}

						{activeTab === "bank" && (
							<div>
								<div className="mb-6 max-w-3xl space-y-3">
									<Row label="Account Type">
										<select className={`${selBare} ${W273}`} disabled={!canEdit || isEditingBank}
											value={bankForm.acc_type}
											onChange={e => setBankForm(f => ({ ...f, acc_type: e.target.value }))}>
											<option value="">Select</option>
											<option value="D">Disbursement</option>
											<option value="C">Commission</option>
										</select>
									</Row>
									<Row label="Account Name">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											value={bankForm.acc_name}
											onChange={e => setBankForm(f => ({ ...f, acc_name: e.target.value }))} />
									</Row>
									<Row label="Account No">
										<input className={`${inpBare} ${WIDE}`}
											disabled={!canEdit || isEditingBank}
											maxLength={50}
											value={bankForm.acc_no}
											onChange={e => setBankForm(f => ({ ...f, acc_no: e.target.value }))} />
									</Row>
									<Row label="Bank">
										<select className={`${selBare} ${W273}`} disabled={!canEdit}
											value={bankForm.bank}
											onChange={e => setBankForm(f => ({ ...f, bank: e.target.value }))}>
											<option value="">Select</option>
											{(options.banks ?? []).map(o => (
												<option key={o.value} value={o.value}>{o.label}</option>
											))}
										</select>
									</Row>
									<Row label="Bank Branch Name">
										<input className={`${inpBare} ${WIDE}`} disabled={!canEdit}
											maxLength={200}
											value={bankForm.bank_brch}
											onChange={e => setBankForm(f => ({ ...f, bank_brch: e.target.value }))} />
									</Row>
									<Row label="Beneficiary Type (BI)">
										<select className={`${selBare} ${W273}`} disabled={!canEdit}
											value={bankForm.beneficiary_type}
											onChange={e => setBankForm(f => ({ ...f, beneficiary_type: e.target.value }))}>
											<option value="">Select</option>
											{(options.beneficiary_types ?? []).map(o => (
												<option key={o.value} value={o.value}>{o.label}</option>
											))}
										</select>
									</Row>
									<Row label="Resident Status">
										<select className={`${selBare} ${W273}`} disabled={!canEdit}
											value={bankForm.resident_status}
											onChange={e => setBankForm(f => ({ ...f, resident_status: e.target.value }))}>
											<option value="">Select</option>
											{(options.resident_statuses ?? []).map(o => (
												<option key={o.value} value={o.value}>{o.label}</option>
											))}
										</select>
									</Row>
									<Row label="Last Update">
										<input className={`${inpBare} ${W100}`} disabled readOnly value={bankLastUpdate} />
									</Row>
									<Row label="Default">
										<label className="flex items-center gap-2 pt-2 text-sm text-[var(--app-text)] cursor-pointer select-none">
											<input type="checkbox" className="h-4 w-4 accent-blue-600"
												disabled={!canEdit}
												checked={bankForm.is_default}
												onChange={e => setBankForm(f => ({ ...f, is_default: e.target.checked }))} />
											Default
										</label>
									</Row>
									<Row>
										<div className="flex flex-wrap gap-3 pt-2">
											{canEdit && (
												<button onClick={handleBankSave} disabled={saving.bank} className={btnPrimary}>
													{saving.bank ? "Saving…" : isEditingBank ? "Update" : "Save"}
												</button>
											)}
											<button type="button" onClick={handleBankCancel} className={btnSecondary}>Cancel</button>
										</div>
									</Row>
								</div>

								<BankTable rows={disbAccounts} title="Disbursement Account" />
								<BankTable rows={commAccounts} title="Commission Account" />
							</div>
						)}

						{activeTab === "add" && (
							<div className="max-w-2xl space-y-3">
								<Heading>Additional</Heading>
								<Row label="Area">
									<select className={`${selBare} ${W273}`} disabled={!canEdit}
										value={additional.bd_area}
										onChange={e => setAdditional(a => ({ ...a, bd_area: e.target.value }))}>
										<option value="">Select</option>
										{(options.areas ?? []).map(o => (
											<option key={o.value} value={o.value}>{o.label}</option>
										))}
									</select>
								</Row>
								<Row label="CMO">
									<select className={`${selBare} ${W273}`} disabled={!canEdit}
										value={additional.cmo}
										onChange={e => setAdditional(a => ({ ...a, cmo: e.target.value }))}>
										<option value="">Select</option>
										{(options.cmos ?? []).map(o => (
											<option key={o.value} value={o.value}>{o.label}</option>
										))}
									</select>
								</Row>
								<Row label="Brand">
									<select className={`${selBare} ${W273}`} disabled={!canEdit}
										value={additional.brand}
										onChange={e => setAdditional(a => ({ ...a, brand: e.target.value }))}>
										<option value="">Select</option>
										{(options.brands ?? []).map(o => (
											<option key={o.value} value={o.value}>{o.label}</option>
										))}
									</select>
								</Row>
								<Row>
									<div className="flex flex-wrap gap-3 pt-2">
										{canEdit && (
											<button onClick={handleSaveAdditional} disabled={saving.add} className={btnPrimary}>
												{saving.add ? "Saving…" : "Save"}
											</button>
										)}
										{cancelBtn()}
									</div>
								</Row>
							</div>
						)}

						{activeTab === "dev" && (
							<div className="space-y-4">
								<div className="overflow-x-auto">
									<table className="w-full border-collapse">
										<thead>
											<tr>
												<th colSpan={3}
													className="border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-left text-sm font-semibold text-[var(--app-text)]">
													Document Checklist
												</th>
											</tr>
											<tr className="bg-[var(--app-surface)]">
												<th className={`${thCls} w-[97px]`}>Sdh Diterima</th>
												<th className={`${thCls} w-[103px]`}>Blm Diterima</th>
												<th className={`${thCls} text-left`}>Dokumen</th>
											</tr>
										</thead>
										<tbody>
											{deviItems.length === 0 ? (
												<tr>
													<td colSpan={3} className={`${tdCls} py-4 text-red-600`}>Data Not Found..</td>
												</tr>
											) : deviItems.map(item => (
												<tr key={item.dev_cd}>
													<td className={tdCls}>
														<input type="radio"
															name={`dev_${item.dev_cd}`}
															disabled={!canEdit}
															checked={item.is_check === "1"}
															onChange={() => handleToggleDeviation(item.dev_cd, true)}
															className="h-4 w-4" />
													</td>
													<td className={tdCls}>
														<input type="radio"
															name={`dev_${item.dev_cd}`}
															disabled={!canEdit}
															checked={item.is_check !== "1"}
															onChange={() => handleToggleDeviation(item.dev_cd, false)}
															className="h-4 w-4" />
													</td>
													<td className={`${tdCls} text-left`}>{item.description}</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>

								<p className="text-sm text-[var(--app-text)]">
									Copy KTP yang harus diterima oleh Genie adalah copy KTP<br />
									yang nama pejabatnya tertulis di Kartu Identitas Dealer
								</p>

								<div className="max-w-4xl space-y-2 pt-2">
									{(["note1", "note2", "note3", "note4", "note5"] as const).map((k, i) => (
										<Row key={k} label={i === 0 ? "Pertimbangan" : undefined} labelWidth="w-32">
											<textarea rows={1} maxLength={250}
												className={`${inp} resize-y`}
												disabled={!canEdit}
												value={devNotes[k]}
												onChange={e => setDevNotes(n => ({ ...n, [k]: e.target.value }))} />
										</Row>
									))}
									<Row label="Janji CMO" labelWidth="w-32">
										<textarea rows={3} maxLength={4000}
											className={`${inp} resize-y`}
											disabled={!canEdit}
											value={devNotes.janji}
											onChange={e => setDevNotes(n => ({ ...n, janji: e.target.value }))} />
									</Row>
									<Row labelWidth="w-32">
										<div className="flex flex-wrap gap-3 pt-2">
											{canEdit && (
												<button onClick={handleSaveDevNotes} disabled={saving.dev} className={btnPrimary}>
													{saving.dev ? "Saving…" : "Update"}
												</button>
											)}
											{cancelBtn()}
										</div>
									</Row>
								</div>
							</div>
						)}

						{activeTab === "doc" && (
							<div>
								<Heading>Upload Dealer File</Heading>
								<table className="w-full border-collapse">
									<tbody>
										{DEALER_DOCS.map(doc => {
											const existing = docFiles[doc.key] || [];
											return (
												<tr key={doc.key} className="border-b border-[var(--app-border)] align-top">
													<td className="w-[45%] py-3 pr-4 text-sm text-[var(--app-text)]">
														{doc.hasLainnya ? (
															<div className="flex items-center gap-2">
																<span>{doc.label}</span>
																<input className={`${inpBare} ${W273}`}
																	disabled={!canEdit}
																	value={docLainnya}
																	onChange={e => setDocLainnya(e.target.value)} />
															</div>
														) : doc.label}
													</td>
													<td className="w-[55%] py-3">
														{canEdit && fileChooser(doc.key)}
														{docErrors[doc.key] && (
															<p className="mt-1.5 text-xs font-medium text-red-600">{docErrors[doc.key]}</p>
														)}
														{existing.length > 0 ? (
															<div className={`flex flex-wrap gap-2 ${canEdit ? "mt-2.5" : ""}`}>
																{existing.map(f => {
																	const fullName = `${f.file_nm}${f.file_ext ? `.${f.file_ext}` : ""}`;
																	return (
																		<div key={f.id}
																			className="flex items-center gap-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-1.5">
																			<div className="flex flex-shrink-0 items-center gap-1.5">
																				<button type="button" onClick={() => handleFilePreview(f)}
																					title="View file" className={FILE_ACTION_BTN}>
																					<EyeIcon />
																					View
																				</button>
																				<button type="button" onClick={() => downloadFileById(f.id)}
																					title="Download file" disabled={downloading === f.id}
																					className={FILE_ACTION_BTN}>
																					<DownloadIcon />
																					{downloading === f.id ? "Downloading…" : "Download"}
																				</button>
																			</div>
																			<span className="max-w-[180px] truncate text-xs text-[var(--app-text)]" title={fullName}>
																				{fullName}
																			</span>
																			{f.created_date && (
																				<span className="whitespace-nowrap text-[11px] text-[var(--app-text)]">{f.created_date}</span>
																			)}
																			{canEdit && (
																				<button onClick={() => handleFileDelete(f.id)} title="Delete"
																					className="text-[var(--app-text)] opacity-50 transition-colors hover:text-red-500 hover:opacity-100">
																					<svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
																						<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
																					</svg>
																				</button>
																			)}
																		</div>
																	);
																})}
															</div>
														) : !canEdit ? (
															<span className="text-xs italic text-[var(--app-text)]">No file uploaded</span>
														) : null}
													</td>
												</tr>
											);
										})}
									</tbody>
								</table>
							</div>
						)}

						{activeTab === "notes" && (
							<div>
								<Heading>Additional Notes</Heading>
								<textarea
									value={notes}
									disabled={!notesCanEdit}
									onChange={e => setNotes(e.target.value)}
									className={`${inp} h-[150px] resize-y font-sans text-xs`}
								/>
								<div className="mt-4 flex justify-center gap-3">
									{notesCanEdit && (
										<button onClick={handleSaveNotes} disabled={saving.notes} className={btnPrimary}>
											{saving.notes ? "Saving…" : notesSaved ? "Update" : "Save"}
										</button>
									)}
									{cancelBtn()}
								</div>
							</div>
						)}

					</div>
				</div>
			</div>
		</div>
	);
};

export default SupplierEntryPage;