import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  OrderRecord,
  ServiceItem,
  OrderWorkAiTriageResult,
  HumanCheckupChecks,
  HumanCheckupRecord,
  AToZStageReadiness,
} from '../types';
import {
  buildWorkOrder,
  auditInputs,
  buildExecutionPlan,
  buildDeliveryPackage,
  UNIVERSAL_QUALITY_GATE,
  SERVICE_PROTOCOLS,
  ChangeLogEntry,
  ExecutionTask,
  cleanFinalDeliverableText,
  evaluateQualityChecks,
  isClientOwnedDeliverable,
  normalizeServiceId,
  getServiceProtocol,
} from '../services/workEngineService';
import { BrandLogo } from './BrandLogo';
import { MarkdownPreview } from './MarkdownPreview';
import {
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Layers,
  Send,
  Eye,
  CheckSquare,
  ArrowRight,
  Sparkles,
  FileCheck,
  RefreshCw,
  Save,
  Clock,
  Play,
  Pause,
  Upload,
  PlusCircle,
} from 'lucide-react';

interface WorkCompletionModalProps {
  order: OrderRecord;
  service: ServiceItem;
  onClose: () => void;
  onDelivered?: () => void;
}

export const WorkCompletionModal: React.FC<WorkCompletionModalProps> = ({
  order: initialOrder,
  service,
  onClose,
  onDelivered,
}) => {
  const {
    allOrders,
    allInvoices,
    allPayments,
    deliverOrder,
    uploadDeliverableFile,
    submitHumanCheckup,
    logOrderTimesheet,
    proposeChangeRequest,
    updateOrderStatus,
    holdOrder,
    markOrderNeedsInfo,
    closeOrder,
    saveOrderWorkState,
    executeOrderWorkEngine,
    showToast,
  } = useApp();

  const order = useMemo(
    () => allOrders.find((o) => o.orderId === initialOrder.orderId) || initialOrder,
    [allOrders, initialOrder]
  );

  // Find associated invoice & payments to strictly verify PAID_VERIFIED status
  const invoice = allInvoices.find((i) => i.orderId === order.orderId || i.invoiceId === order.orderId);
  const payment = allPayments.find((p) => p.orderId === order.orderId);

  const isPaidVerified =
    order.status === 'Verified' ||
    order.status === 'PAID_VERIFIED' ||
    invoice?.status === 'paid_verified' ||
    payment?.status === 'Verified';

  // 8 Stages definition
  const STAGES = [
    { number: 1, name: 'Work Order', key: 'work_order' },
    { number: 2, name: 'Input Audit', key: 'input_audit' },
    { number: 3, name: 'Plan', key: 'plan' },
    { number: 4, name: 'Execute', key: 'execute' },
    { number: 5, name: 'Checkpoint', key: 'checkpoint' },
    { number: 6, name: 'Quality Gate', key: 'quality_gate' },
    { number: 7, name: 'Delivery', key: 'delivery' },
    { number: 8, name: 'Revision & Close', key: 'revision_close' },
  ];

  const [activeStage, setActiveStage] = useState<number>(1);

  const canonicalServiceId = useMemo(
    () => normalizeServiceId(service.serviceId || order.serviceId || service.id),
    [service.serviceId, service.id, order.serviceId]
  );

  // Stage 1: Work Order Data
  const workOrder = useMemo(() => {
    return buildWorkOrder(
      order.orderId,
      order.clientId,
      order.clientName || 'Valued Client',
      canonicalServiceId,
      service.name,
      order.details || '',
      order.quoteAmount || service.fixedPriceUSD || 25,
      'USD',
      3,
      isPaidVerified
    );
  }, [order, service, canonicalServiceId, isPaidVerified]);

  // Stage 2: Input Audit
  const inputAudit = useMemo(() => {
    const uploadedNames = (order.files || [])
      .map((f) => f.fileName || f.name || f.fileId || '')
      .filter(Boolean);
    const enrichedDetails = [
      order.details || '',
      order.intake && Object.keys(order.intake).length > 0 ? JSON.stringify(order.intake) : '',
    ]
      .filter(Boolean)
      .join(' ');
    return auditInputs(canonicalServiceId, enrichedDetails, uploadedNames);
  }, [canonicalServiceId, order.details, order.intake, order.files]);

  // Stage 3: Plan & Interactive Execution Tasks
  const basePlan = useMemo(() => {
    const estimatedHours =
      (order as any).hours ||
      (order.timesheet?.length
        ? Math.round(order.timesheet.reduce((acc, t) => acc + (t.minutes || 0), 0) / 60)
        : Math.max(1, Math.round((order.quoteAmount || 50) / 30))) ||
      2;
    return buildExecutionPlan(canonicalServiceId, estimatedHours);
  }, [canonicalServiceId, order]);

  const [executionTasks, setExecutionTasks] = useState<ExecutionTask[]>(() => basePlan.tasks);
  const plan = useMemo(() => ({ ...basePlan, tasks: executionTasks }), [basePlan, executionTasks]);

  // Stage 4: Execution Output & Change Log
  const [outputContent, setOutputContent] = useState<string>(() => {
    return `# Working Buffer: ${service.name}
Order ID: ${order.orderId}
Client: ${order.clientName || 'Client'}
Created: ${new Date().toLocaleDateString()}
Execution Status: Pending Execution

## Client Specifications
${order.details || 'Standard catalog scope per Work Order.'}

## Working Output
[Run "Execute Real Work Engine" or "Generate Draft via Gemini AI" to synthesize real structured output from client specifications.]`;
  });

  const [changeLogs, setChangeLogs] = useState<ChangeLogEntry[]>([]);
  const [newLogAction, setNewLogAction] = useState('');
  const [runningAiTriage, setRunningAiTriage] = useState(false);
  const [aiTriageResult, setAiTriageResult] = useState<OrderWorkAiTriageResult | null>(null);
  const [runningAiDraft, setRunningAiDraft] = useState(false);
  const [runningEngineJob, setRunningEngineJob] = useState(false);
  const [savingWorkState, setSavingWorkState] = useState(false);

  // Stage 2: Custom NEEDS_INFO state
  const [customMissingField, setCustomMissingField] = useState('');
  const [customInfoNote, setCustomInfoNote] = useState('');

  // Stage 3: Change Request (>15% scope overrun) state
  const [showCrForm, setShowCrForm] = useState(false);
  const [crTitle, setCrTitle] = useState('');
  const [crHours, setCrHours] = useState('2');
  const [crPrice, setCrPrice] = useState('40');
  const [crNewDueDate, setCrNewDueDate] = useState(() => new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [crNotes, setCrNotes] = useState('');
  const [submittingCr, setSubmittingCr] = useState(false);

  // Stage 4: Human Work Session Timer & Timesheet Logger
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [manualMinutes, setManualMinutes] = useState('30');
  const [workSessionNote, setWorkSessionNote] = useState('');
  const [workSessionTaskId, setWorkSessionTaskId] = useState('');
  const [loggingTimesheet, setLoggingTimesheet] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const trackedMinutes = useMemo(() => {
    if (Array.isArray(order.timesheet) && order.timesheet.length > 0) {
      return order.timesheet.reduce((acc, entry) => acc + Number(entry.minutes || 0), 0);
    }
    return Number(order.workState?.trackedMinutes || 0);
  }, [order.timesheet, order.workState?.trackedMinutes]);

  // Stage 5: Checkpoint Preview
  const [checkpointApproved, setCheckpointApproved] = useState<boolean>(false);

  // Stage 7: Editable Delivery Note & Binary File Upload
  const [customWhatWasDone, setCustomWhatWasDone] = useState('');
  const [customHowToUse, setCustomHowToUse] = useState('');
  const [customKnownLimits, setCustomKnownLimits] = useState('');
  const [customNextSteps, setCustomNextSteps] = useState('');
  const [uploadFileTitle, setUploadFileTitle] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadBase64, setUploadBase64] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);

  // Stage 8: Revision and Close
  const [revisionCount, setRevisionCount] = useState<number>(order.revisionsUsed || 0);

  // Stage 6: Human Expert Checkup & A-to-Z Readiness State
  const [humanCheckup, setHumanCheckup] = useState<HumanCheckupRecord | null>(null);
  const [humanCheckupHistory, setHumanCheckupHistory] = useState<HumanCheckupRecord[]>([]);
  const [isCheckupStale, setIsCheckupStale] = useState<boolean>(false);
  const [draftFingerprint, setDraftFingerprint] = useState<string>('');
  const [lastCheckedDraftText, setLastCheckedDraftText] = useState<string | null>(null);
  const [aToZReadiness, setAToZReadiness] = useState<AToZStageReadiness[]>([]);
  const [reviewerName, setReviewerName] = useState<string>('Owner Desk');
  const [checkupNotes, setCheckupNotes] = useState<string>('');
  const [checkupItems, setCheckupItems] = useState<HumanCheckupChecks>({
    scopeAligned: false,
    accuracyVerified: false,
    privacyRedacted: false,
    formattingReviewed: false,
    clientOwnedNeutral: false,
    serviceChecklistComplete: false,
  });
  const [submittingCheckup, setSubmittingCheckup] = useState<boolean>(false);
  const [downloadingReport, setDownloadingReport] = useState<boolean>(false);

  const navigateStage = (nextStage: number) => {
    setActiveStage(nextStage);
    void saveOrderWorkState(order.orderId, { activeStage: nextStage });
  };

  // Hydrate persisted work state from server on open
  useEffect(() => {
    let active = true;
    fetch(`/api/admin/orders/${order.orderId}/work-state`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (typeof data.activeStage === 'number' && data.activeStage >= 1 && data.activeStage <= 8) {
          setActiveStage(data.activeStage);
        }
        if (data.workingDraft) setOutputContent(data.workingDraft);
        if (Array.isArray(data.executionTasks) && data.executionTasks.length > 0) {
          setExecutionTasks(data.executionTasks);
        }
        if (data.universalChecks && typeof data.universalChecks === 'object') {
          setUniversalChecks((prev) => ({ ...prev, ...data.universalChecks }));
        }
        if (data.serviceChecks && typeof data.serviceChecks === 'object') {
          setServiceChecks((prev) => ({ ...prev, ...data.serviceChecks }));
        }
        if (data.aiTriageResult) {
          setAiTriageResult(data.aiTriageResult);
        }
        if (data.humanCheckup) {
          setHumanCheckup(data.humanCheckup);
          if (data.humanCheckup.reviewerName) setReviewerName(data.humanCheckup.reviewerName);
          if (data.humanCheckup.checkedItems) setCheckupItems(data.humanCheckup.checkedItems);
          if (data.workingDraft && !data.isCheckupStale) setLastCheckedDraftText(data.workingDraft);
        }
        if (Array.isArray(data.humanCheckupHistory)) {
          setHumanCheckupHistory(data.humanCheckupHistory);
        }
        if (typeof data.isCheckupStale === 'boolean') {
          setIsCheckupStale(data.isCheckupStale);
        }
        if (typeof data.draftFingerprint === 'string') {
          setDraftFingerprint(data.draftFingerprint);
        }
        if (Array.isArray(data.aToZReadiness)) {
          setAToZReadiness(data.aToZReadiness);
        }
        if (Array.isArray(data.changeLogs) && data.changeLogs.length > 0) {
          setChangeLogs(data.changeLogs);
        }
        if (typeof data.revisionCount === 'number') setRevisionCount(data.revisionCount);
        if (typeof data.checkpointApproved === 'boolean') setCheckpointApproved(data.checkpointApproved);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [order.orderId]);

  const handleRunLiveTriage = async () => {
    setRunningAiTriage(true);
    try {
      const triageDetails =
        [
          order.details || '',
          order.intake && Object.keys(order.intake).length > 0 ? JSON.stringify(order.intake) : '',
        ]
          .filter(Boolean)
          .join('\n') || `Service: ${service.name}`;
      const res = await fetch('/api/intake/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.orderId,
          serviceId: canonicalServiceId,
          serviceName: service.name,
          details: triageDetails,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('AI Triage Unavailable', data.error || 'Gemini intake triage could not complete.', 'warning');
        return;
      }
      setAiTriageResult(data.triage || null);
      await saveOrderWorkState(order.orderId, {
        aiTriageResult: data.triage || null,
        logEntry: { action: 'Executed live Gemini intake triage', reason: 'Stage 2 verification', operator: 'Camellia AI' },
      });
      showToast('Live Intake Triage Complete', 'Real Gemini completeness & risk assessment ready.', 'success');
    } catch (err: any) {
      showToast('Network Error', err?.message || 'Failed to run triage.', 'error');
    } finally {
      setRunningAiTriage(false);
    }
  };

  const handleToggleTask = async (taskId: string) => {
    const updated = executionTasks.map((t) => {
      if (t.id !== taskId) return t;
      const nextCompleted = !t.completed;
      return {
        ...t,
        completed: nextCompleted,
        status: (nextCompleted ? 'COMPLETED' : 'PENDING') as ExecutionTask['status'],
      };
    });
    setExecutionTasks(updated);
    await saveOrderWorkState(order.orderId, { executionTasks: updated });
  };

  const handleRunServerEngine = async () => {
    setRunningEngineJob(true);
    try {
      const res = await executeOrderWorkEngine(order.orderId);
      if (res.success && res.job) {
        if (res.job.workingDraft) setOutputContent(res.job.workingDraft);
        if (Array.isArray(res.job.changeLogs)) setChangeLogs(res.job.changeLogs);
        if (Array.isArray(res.job.executionTasks) && res.job.executionTasks.length > 0) {
          setExecutionTasks(res.job.executionTasks);
        }
        if (res.job.universalChecks) setUniversalChecks(res.job.universalChecks);
        if (typeof res.job.activeStage === 'number') setActiveStage(res.job.activeStage);
        if (typeof res.job.checkpointApproved === 'boolean') setCheckpointApproved(res.job.checkpointApproved);
      }
    } finally {
      setRunningEngineJob(false);
    }
  };

  const handleGenerateAiDraft = async () => {
    setRunningAiDraft(true);
    try {
      const intakeSummary =
        [
          order.details || '',
          order.intake && Object.keys(order.intake).length > 0 ? JSON.stringify(order.intake) : '',
        ]
          .filter(Boolean)
          .join('\n') || `Service: ${service.name}`;
      const res = await fetch('/api/work/ai-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.orderId,
          serviceId: canonicalServiceId,
          serviceName: service.name,
          clientName: order.clientName || 'Client',
          intakeDetails: intakeSummary,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.draft?.outputContent) {
        showToast('AI Draft Unavailable', data.error || 'Gemini API did not return a draft.', 'warning');
        return;
      }
      const nextDraft = String(data.draft.outputContent);
      const entry: ChangeLogEntry = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        action: `Generated live Gemini draft (${data.draft.model || 'gemini'})`,
        reason: 'Stage 4 live AI execution',
        operator: 'Camellia AI',
      };
      const evaluatedQc = evaluateQualityChecks(nextDraft, order, canonicalServiceId);
      setOutputContent(nextDraft);
      setUniversalChecks(evaluatedQc);
      setChangeLogs((prev) => [...prev, entry]);
      await saveOrderWorkState(order.orderId, {
        workingDraft: nextDraft,
        universalChecks: evaluatedQc,
        logEntry: entry,
      });
      showToast('Live Draft Ready', 'Gemini working draft generated and saved to server.', 'success');
    } catch (err: any) {
      showToast('Network Error', err?.message || 'Failed to generate AI draft.', 'error');
    } finally {
      setRunningAiDraft(false);
    }
  };

  const handleSaveDraftToServer = async () => {
    setSavingWorkState(true);
    try {
      const evaluatedQc = evaluateQualityChecks(outputContent, order, canonicalServiceId);
      setUniversalChecks(evaluatedQc);
      const saved = await saveOrderWorkState(order.orderId, {
        workingDraft: outputContent,
        universalChecks: evaluatedQc,
        serviceChecks,
        activeStage,
      });
      if (saved) {
        showToast('Draft Saved', 'Working copy & automated QC scan persisted to server job ledger.', 'success');
      } else {
        showToast('Save Failed', 'Could not save working draft to server.', 'error');
      }
    } finally {
      setSavingWorkState(false);
    }
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLogAction.trim()) return;
    const entry: ChangeLogEntry = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      action: newLogAction.trim(),
      reason: 'Manual execution note',
      operator: 'Owner Desk',
    };
    setChangeLogs((prev) => [...prev, entry]);
    setNewLogAction('');
    await saveOrderWorkState(order.orderId, { workingDraft: outputContent, logEntry: entry });
    showToast('Log Entry Saved', 'Change persisted in server execution ledger.', 'info');
  };

  // Stage 6: Quality Gate (initialized conservatively as unverified false until checked/scanned)
  const protocol = getServiceProtocol(canonicalServiceId) || SERVICE_PROTOCOLS[canonicalServiceId];
  const [universalChecks, setUniversalChecks] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    UNIVERSAL_QUALITY_GATE.forEach((item) => {
      init[item.id] = false;
    });
    return init;
  });

  const [serviceChecks, setServiceChecks] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    if (protocol) {
      protocol.qualityGateItems.forEach((_, idx) => {
        init[`SQ-${idx}`] = false;
      });
    }
    return init;
  });

  const handleRunAutomatedQcScan = async () => {
    const nextUniversal = evaluateQualityChecks(outputContent, order, canonicalServiceId);
    setUniversalChecks(nextUniversal);
    // Do NOT auto-tick human service-specific checklist items (SQ-*): a human expert must verify them.
    await saveOrderWorkState(order.orderId, {
      workingDraft: outputContent,
      universalChecks: nextUniversal,
      serviceChecks,
      logEntry: {
        action: 'Ran automated Stage 6 QC scan (service-specific checks retained for human verification)',
        reason: 'Stage 6 QC_CHECK',
        operator: 'Work Engine QC',
      },
    });
    const passedAll = UNIVERSAL_QUALITY_GATE.every((item) => Boolean(nextUniversal[item.id]));
    showToast(
      passedAll ? 'Automated QC Passed' : 'QC Issues Detected',
      passedAll
        ? 'Automated checks passed. Now manually verify service-specific items & sign off the Human Expert Checkup.'
        : 'Output draft requires >=80 substantive chars without [TODO]/placeholder markers.',
      passedAll ? 'success' : 'warning'
    );
  };

  const allUniversalPassed = UNIVERSAL_QUALITY_GATE.every((item) => Boolean(universalChecks[item.id]));
  const allServicePassed = (protocol?.qualityGateItems || []).every((_, idx) => Boolean(serviceChecks[`SQ-${idx}`]));
  const qualityGatePassed = allUniversalPassed && allServicePassed;
  const localDraftEditedAfterCheckup = Boolean(
    humanCheckup && lastCheckedDraftText !== null && outputContent.trim() !== lastCheckedDraftText.trim()
  );
  const effectiveCheckupStale = isCheckupStale || localDraftEditedAfterCheckup;
  const humanCheckupApprovedFresh = Boolean(humanCheckup?.verdict === 'approved' && !effectiveCheckupStale);
  const allHumanItemsChecked = Object.values(checkupItems).every(Boolean);

  const handleSubmitHumanCheckup = async (verdict: 'approved' | 'changes_requested') => {
    if (!reviewerName.trim() || reviewerName.trim().length < 2) {
      showToast('Reviewer Name Required', 'Enter the human specialist name signing off this checkup.', 'warning');
      return;
    }
    if (verdict === 'changes_requested' && checkupNotes.trim().length < 5) {
      showToast('Notes Required', 'Explain what needs rework before sending back to Stage 4.', 'warning');
      return;
    }
    if (verdict === 'approved' && !allHumanItemsChecked) {
      showToast('Checkup Incomplete', 'Verify all 6 human expert checkup items before approving.', 'warning');
      return;
    }
    setSubmittingCheckup(true);
    try {
      const effectiveItems: HumanCheckupChecks = {
        ...checkupItems,
        serviceChecklistComplete: checkupItems.serviceChecklistComplete && allServicePassed,
      };
      const res = await submitHumanCheckup(order.orderId, {
        reviewerName: reviewerName.trim(),
        verdict,
        notes: checkupNotes.trim(),
        checkedItems: effectiveItems,
        workingDraft: outputContent,
        stage: 6,
      });
      if (res.success && res.humanCheckup) {
        setHumanCheckup(res.humanCheckup);
        if (Array.isArray(res.humanCheckupHistory)) setHumanCheckupHistory(res.humanCheckupHistory);
        setIsCheckupStale(Boolean(res.isCheckupStale));
        if (res.draftFingerprint) setDraftFingerprint(res.draftFingerprint);
        if (Array.isArray(res.aToZReadiness)) setAToZReadiness(res.aToZReadiness);
        setLastCheckedDraftText(outputContent);
        if (verdict === 'approved') {
          setActiveStage(7);
        } else {
          setActiveStage(4);
        }
      }
    } finally {
      setSubmittingCheckup(false);
    }
  };

  const handleDownloadAToZReport = async () => {
    setDownloadingReport(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.orderId}/a-to-z-report`);
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        showToast('Report Failed', 'Could not generate A-to-Z audit report.', 'error');
        return;
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${order.orderId}_A-to-Z_Checkup_Report.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Audit Report Exported', `Downloaded ${order.orderId}_A-to-Z_Checkup_Report.json.`, 'success');
    } catch (err: any) {
      showToast('Export Error', err?.message || 'Unable to download audit report.', 'error');
    } finally {
      setDownloadingReport(false);
    }
  };

  // Stage 7: Delivery Package (clean final client copy without AI DRAFT banner)
  const cleanFinalBody = useMemo(
    () => cleanFinalDeliverableText(outputContent, isClientOwnedDeliverable(canonicalServiceId)),
    [outputContent, canonicalServiceId]
  );

  const deliveryPkg = useMemo(() => {
    return buildDeliveryPackage(workOrder, cleanFinalBody, 'v1.0');
  }, [workOrder, cleanFinalBody]);

  // Blocker / On Hold modal state
  const [onHoldReason, setOnHoldReason] = useState<string>('');
  const [showHoldModal, setShowHoldModal] = useState<boolean>(false);

  const handleSetOnHold = async () => {
    if (!onHoldReason.trim()) return;
    const ok = await holdOrder(order.orderId, onHoldReason.trim());
    if (ok) {
      setShowHoldModal(false);
    }
  };

  const handleSetNeedsInfo = async () => {
    const combinedMissing = [
      ...inputAudit.missingInputs,
      ...(customMissingField.trim() ? [customMissingField.trim()] : []),
    ];
    const ok = await markOrderNeedsInfo(
      order.orderId,
      combinedMissing.length > 0 ? combinedMissing : ['Clarification on project scope / assets'],
      customInfoNote.trim() || undefined
    );
    if (ok) {
      setCustomMissingField('');
      setCustomInfoNote('');
    }
  };

  const handleLogTimesheet = async (e: React.FormEvent) => {
    e.preventDefault();
    const timerMins = timerSeconds > 0 ? Math.max(1, Math.ceil(timerSeconds / 60)) : 0;
    const mins = timerMins > 0 ? timerMins : Math.max(1, Math.round(Number(manualMinutes) || 0));
    if (!mins || !workSessionNote.trim()) {
      showToast('Timesheet Entry Incomplete', 'Enter positive minutes (or stop timer) and a work note.', 'warning');
      return;
    }
    setLoggingTimesheet(true);
    try {
      const ok = await logOrderTimesheet(order.orderId, mins, workSessionNote.trim(), workSessionTaskId || undefined);
      if (ok) {
        if (workSessionTaskId) {
          setExecutionTasks((prev) =>
            prev.map((t) => (t.id === workSessionTaskId ? { ...t, completed: true, status: 'COMPLETED' } : t))
          );
        }
        setTimerRunning(false);
        setTimerSeconds(0);
        setWorkSessionNote('');
        setWorkSessionTaskId('');
      }
    } finally {
      setLoggingTimesheet(false);
    }
  };

  const handleProposeChangeRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const hours = Number(crHours);
    const price = Number(crPrice);
    if (!crTitle.trim() || !Number.isFinite(hours) || hours <= 0 || !Number.isFinite(price) || price < 0) {
      showToast('Change Request Incomplete', 'Title, positive extra hours, and non-negative price are required.', 'warning');
      return;
    }
    setSubmittingCr(true);
    try {
      const ok = await proposeChangeRequest(order.orderId, {
        title: crTitle.trim(),
        hours,
        price,
        newDueDate: crNewDueDate,
        notes: crNotes.trim() || undefined,
      });
      if (ok) {
        setShowCrForm(false);
        setCrTitle('');
        setCrNotes('');
      }
    } finally {
      setSubmittingCr(false);
    }
  };

  const handlePickDeliverableFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      showToast('File Too Large', 'Deliverable files must be 10 MB or smaller.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadFileName(file.name);
        if (!uploadFileTitle) {
          setUploadFileTitle(`${service.name} — ${file.name}`);
        }
        setUploadBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadClientAttachment = async (fileId: string, fileName: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${order.orderId}/files/${fileId}`);
      if (!res.ok) {
        showToast('Download Failed', 'Could not retrieve client attachment from server.', 'error');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || fileId;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      showToast('Download Error', err?.message || 'Failed to download attachment.', 'error');
    }
  };

  const handleUploadCraftedFile = async () => {
    if (!uploadFileName || !uploadBase64) {
      showToast('No File Selected', 'Choose a finished file (.pdf, .docx, .xlsx, .csv, .png, .svg, .zip, etc.) first.', 'warning');
      return;
    }
    if (!humanCheckupApprovedFresh) {
      showToast('Human Checkup Required', 'Complete and approve the Stage 6 Human Expert Checkup before delivering a crafted file.', 'warning');
      navigateStage(6);
      return;
    }
    setUploadingFile(true);
    try {
      const ok = await uploadDeliverableFile(order.orderId, {
        title: uploadFileTitle.trim() || `${service.name} Deliverable File`,
        summary: deliveryPkg.twoToThreeLineSummary,
        fileName: uploadFileName,
        base64Data: uploadBase64,
        deliveryNote: {
          whatWasDone: customWhatWasDone.trim() || deliveryPkg.actionsTakenLog.join('\n'),
          howToUse: customHowToUse.trim() || deliveryPkg.clientToDo,
          whatsIncluded: `${uploadFileName}, ${deliveryPkg.files.map((f) => f.filename).join(', ')}`,
          knownLimits: customKnownLimits.trim() || undefined,
          nextSteps: customNextSteps.trim() || deliveryPkg.revisionPolicy,
        },
        publishNow: true,
        requireHumanCheckup: true,
      });
      if (ok) {
        setUploadFileName('');
        setUploadFileTitle('');
        setUploadBase64('');
        setActiveStage(8);
        if (onDelivered) onDelivered();
      }
    } finally {
      setUploadingFile(false);
    }
  };

  const handleFinalDeliver = async () => {
    if (!qualityGatePassed) {
      showToast('Quality Gate Failed', 'All universal and service checklist criteria must pass before delivery.', 'warning');
      navigateStage(6);
      return;
    }
    if (!humanCheckupApprovedFresh) {
      showToast(
        effectiveCheckupStale ? 'Re-Check Required' : 'Human Checkup Required',
        effectiveCheckupStale
          ? 'Draft changed after the last Human Checkup sign-off. Re-approve in Stage 6 before delivery.'
          : 'Complete and approve the Stage 6 Human Expert Checkup before releasing to the client.',
        'warning'
      );
      navigateStage(6);
      return;
    }

    const saved = await saveOrderWorkState(order.orderId, {
      workingDraft: outputContent,
      checkpointApproved,
      universalChecks,
      serviceChecks,
      activeStage: 7,
      state: 'owner_review',
    });
    if (!saved) return;

    const delivered = await deliverOrder(
      order.orderId,
      `${service.name} Production Deliverable Package`,
      deliveryPkg.twoToThreeLineSummary,
      cleanFinalBody,
      canonicalServiceId === 'S-MRS-11' ? 'json' : 'md',
      undefined,
      {
        whatWasDone: customWhatWasDone.trim() || deliveryPkg.actionsTakenLog.join('\n'),
        howToUse: customHowToUse.trim() || deliveryPkg.clientToDo,
        whatsIncluded: deliveryPkg.files.map((f) => f.filename).join(', '),
        knownLimits: customKnownLimits.trim() || undefined,
        nextSteps: customNextSteps.trim() || deliveryPkg.revisionPolicy,
      },
      { requireHumanCheckup: true }
    );
    if (!delivered) return;

    setActiveStage(8);
    if (onDelivered) onDelivered();
  };

  const handleCloseOrder = async () => {
    const ok = await closeOrder(order.orderId);
    if (ok) {
      onClose();
    }
  };

  return (
    <div className="space-y-5 text-xs text-[#E6EDF7]">
      {/* Brand Header & Identity (Section 11) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
        <div className="flex items-center gap-3">
          <BrandLogo variant="full" size="sm" />
          <div className="h-6 w-px bg-slate-800 hidden sm:block" />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-cyan-400 font-bold text-sm">{order.orderId}</span>
              <span className="text-slate-500">•</span>
              <span className="font-heading font-bold text-white text-sm">{service.name}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  isPaidVerified
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                }`}
              >
                {isPaidVerified ? 'PAID_VERIFIED' : `UNPAID (${order.status})`}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Work Completion System (Section 7 & 7A) • Stage {activeStage} of 8: {STAGES[activeStage - 1].name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isClientOwnedDeliverable(canonicalServiceId) ? (
            <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 px-2.5 py-1 rounded-lg border border-cyan-500/30">
              Client Deliverable (Brand-Neutral per Sec 11.3)
            </span>
          ) : (
            <span className="text-[10px] font-mono text-slate-400 bg-slate-800/60 px-2.5 py-1 rounded-lg border border-slate-700">
              M R S Official Package (Branded per Sec 11.2)
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowHoldModal(true)}
            className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold text-xs flex items-center gap-1.5 transition-colors"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Report Blocker (ON_HOLD)</span>
          </button>
        </div>
      </div>

      {/* STRICT GATE CHECK: PAID_VERIFIED ONLY */}
      {!isPaidVerified && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-rose-300 space-y-2 animate-in fade-in">
          <div className="flex items-center gap-2 font-bold text-rose-400 text-sm">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>Strict Rule: Work Completion System Applies ONLY after PAID_VERIFIED</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Per Operating Instructions Section 7: <em>"Applies only after the order status is PAID_VERIFIED. Never start earlier."</em> This order is currently <strong>{order.status}</strong>. Please confirm or verify client payment before beginning execution.
          </p>
          <div className="pt-1 flex items-center gap-3">
            <button
              onClick={() => {
                updateOrderStatus(order.orderId, 'Verified');
                showToast('Status Updated', 'Order marked as PAID_VERIFIED for execution.', 'success');
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs"
            >
              Override: Mark PAID_VERIFIED
            </button>
            <span className="text-[11px] text-slate-400">or wait for authoritative payment reconciliation</span>
          </div>
        </div>
      )}

      {/* Stage Stepper Navigation with Real A-to-Z Readiness Status */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 bg-slate-900/60 p-2 rounded-2xl border border-slate-800">
        {STAGES.map((s) => {
          const isActive = activeStage === s.number;
          const readinessItem = aToZReadiness.find((r) => r.stage === s.number);
          const isDone = readinessItem ? readinessItem.done : activeStage > s.number;
          const isBlocked = Boolean(readinessItem?.blocked) || (s.number === 6 && effectiveCheckupStale);
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => navigateStage(s.number)}
              title={readinessItem?.detail || s.name}
              className={`p-2 rounded-xl text-center flex flex-col items-center gap-1 transition-all ${
                isActive
                  ? 'bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 font-bold shadow-sm'
                  : isBlocked
                  ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                  : isDone
                  ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                  : 'hover:bg-slate-800/60 text-slate-400 border border-transparent'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${
                  isActive
                    ? 'bg-cyan-500 text-slate-950'
                    : isBlocked
                    ? 'bg-amber-500 text-slate-950'
                    : isDone
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {isBlocked ? '!' : isDone ? '✓' : s.number}
              </div>
              <span className="text-[10px] leading-tight truncate w-full">{s.name}</span>
            </button>
          );
        })}
      </div>

      {/* STAGE 1: WORK ORDER */}
      {activeStage === 1 && (
        <div className="space-y-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-cyan-400" />
              Stage 1: Official Work Order
            </h3>
            <span className="text-slate-400 text-[11px]">Free revisions: 2 rounds within 7 days</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
              <div>
                <span className="text-slate-500 text-[10px] uppercase font-mono">Order Scope</span>
                <p className="text-slate-200 mt-0.5 leading-relaxed">{workOrder.scopeSummary}</p>
              </div>
              <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Target Deadline:</span>
                <span className="font-mono text-cyan-400 font-bold">{workOrder.deadline}</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Quoted Amount:</span>
                <span className="font-mono text-emerald-400 font-bold">${workOrder.quotedAmount} {workOrder.currency}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
              <span className="text-slate-500 text-[10px] uppercase font-mono">Numbered Deliverables</span>
              <ul className="space-y-1 text-slate-300">
                {workOrder.numberedDeliverables.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-cyan-400 font-mono font-bold">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 border-t border-slate-800/60 text-[11px] text-slate-400">
                <span>Input requirements: {workOrder.inputFilesList.join(', ')}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={() => navigateStage(2)}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
            >
              <span>Proceed to Stage 2: Input Audit</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 2: INPUT AUDIT */}
      {activeStage === 2 && (
        <div className="space-y-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-cyan-400" />
              Stage 2: Input Audit & Completeness Check
            </h3>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] text-slate-400">Compare uploaded files & run live Gemini triage</span>
              <button
                type="button"
                onClick={handleRunLiveTriage}
                disabled={runningAiTriage}
                className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 font-bold text-[11px] flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3 h-3 ${runningAiTriage ? 'animate-spin' : ''}`} />
                <span>{runningAiTriage ? 'Running AI Triage...' : 'Run Live Gemini Intake Triage'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {Array.isArray(order.files) && order.files.length > 0 && (
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                <div className="text-[10px] uppercase font-mono text-slate-400 font-bold">
                  Client Uploaded Files ({order.files.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {order.files.map((f, fIdx) => {
                    const fName = f.fileName || f.name || f.fileId || `Attachment-${fIdx + 1}`;
                    return (
                      <button
                        key={f.fileId || `${fName}-${fIdx}`}
                        type="button"
                        onClick={() => {
                          if (f.fileId) {
                            void handleDownloadClientAttachment(f.fileId, fName);
                          } else {
                            showToast('Metadata Only', `${fName} has no binary file stored.`, 'info');
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-mono text-[11px] flex items-center gap-1.5"
                      >
                        <FileText className="w-3 h-3 shrink-0" />
                        <span>{fName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {aiTriageResult && (
              <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-200 space-y-1">
                <div className="font-bold text-[11px]">
                  Gemini Assessment · Complexity: {String(aiTriageResult.complexity || 'standard').toUpperCase()} · {aiTriageResult.isComplete ? 'Complete' : 'Missing Items'}
                </div>
                {aiTriageResult.threeLineSummary && (
                  <p className="text-[11px] text-slate-300">{aiTriageResult.threeLineSummary}</p>
                )}
              </div>
            )}

            {inputAudit.needsInfo ? (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-2">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Missing Input Detected: Status NEEDS_INFO</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  Missing: {inputAudit.missingInputs.join(', ')}. Deadline clock pauses until provided.
                </p>
                <button
                  type="button"
                  onClick={handleSetNeedsInfo}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                >
                  Set Status to NEEDS_INFO & Notify Client
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>Input audit passed. Required specifications and details verified complete.</span>
              </div>
            )}

            {/* Owner Custom Question / Missing Input Escalation */}
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
              <div className="text-[11px] font-semibold text-slate-300">
                Request Additional Client Input / Clarification (NEEDS_INFO)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={customMissingField}
                  onChange={(e) => setCustomMissingField(e.target.value)}
                  placeholder="Missing item (e.g. Staging SSH host or raw CSV)..."
                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={customInfoNote}
                  onChange={(e) => setCustomInfoNote(e.target.value)}
                  placeholder="Exact question for client..."
                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <button
                type="button"
                onClick={handleSetNeedsInfo}
                disabled={!customMissingField.trim() && !customInfoNote.trim() && !inputAudit.needsInfo}
                className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 border border-amber-500/30 text-amber-300 font-bold text-[11px]"
              >
                Send Custom Info Request & Pause Clock
              </button>
            </div>
          </div>

          <div className="flex justify-between pt-2">
            <button
              onClick={() => navigateStage(1)}
              className="px-3 py-1.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white"
            >
              Back
            </button>
            <button
              onClick={() => navigateStage(3)}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
            >
              <span>Proceed to Stage 3: Plan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: PLAN */}
      {activeStage === 3 && (
        <div className="space-y-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                Stage 3: Task Breakdown Plan (Section 7.0 & 7A.1)
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Decision order: DIRECT first → TOOL-ASSISTED → GUIDED → TEAM HANDOFF last.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-mono text-cyan-400">
                Tracked: {trackedMinutes}m · Est: {plan.totalEstimatedMinutes}m / Quoted: {plan.quotedMinutes}m
              </span>
              <button
                type="button"
                onClick={() => setShowCrForm((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 font-bold text-[10px] flex items-center gap-1"
              >
                <PlusCircle className="w-3 h-3" />
                <span>Scope Change (+15%)</span>
              </button>
            </div>
          </div>

          {/* Execution Mode Banner (7A.1) */}
          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
            <span className="text-[10px] uppercase font-mono text-slate-400 font-bold">
              Primary Execution Mode for this Service:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
              <div className={`p-2 rounded-lg border text-center ${workOrder.executionMode === 'DIRECT' ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 font-bold' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
                <div>MODE 1. DIRECT</div>
                <div className="text-[9px] font-normal text-slate-400 mt-0.5">Produce deliverable directly</div>
              </div>
              <div className={`p-2 rounded-lg border text-center ${workOrder.executionMode === 'GUIDED' ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 font-bold' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
                <div>MODE 2. GUIDED</div>
                <div className="text-[9px] font-normal text-slate-400 mt-0.5">Client account/device setup</div>
              </div>
              <div className={`p-2 rounded-lg border text-center ${workOrder.executionMode === 'TOOL_ASSISTED' ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 font-bold' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
                <div>MODE 3. TOOL-ASSISTED</div>
                <div className="text-[9px] font-normal text-slate-400 mt-0.5">Connected CLI / tools</div>
              </div>
              <div className={`p-2 rounded-lg border text-center ${workOrder.executionMode === 'TEAM_HANDOFF' ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 font-bold' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
                <div>MODE 4. TEAM HANDOFF</div>
                <div className="text-[9px] font-normal text-slate-400 mt-0.5">Owner physical/root action</div>
              </div>
            </div>
          </div>

          {plan.exceedsThreshold && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{plan.requoteNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowCrForm(true)}
                className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold text-[10px]"
              >
                Propose Change Request
              </button>
            </div>
          )}

          {showCrForm && (
            <form onSubmit={handleProposeChangeRequest} className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/40 space-y-2.5">
              <div className="font-bold text-amber-300 text-xs">Propose Formal Change Request (Section 7.0 &gt;15% Overrun)</div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  required
                  value={crTitle}
                  onChange={(e) => setCrTitle(e.target.value)}
                  placeholder="Scope addition title..."
                  className="sm:col-span-2 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  required
                  value={crHours}
                  onChange={(e) => setCrHours(e.target.value)}
                  placeholder="+Hours"
                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono"
                />
                <input
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={crPrice}
                  onChange={(e) => setCrPrice(e.target.value)}
                  placeholder="+$ USD"
                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="date"
                  value={crNewDueDate}
                  onChange={(e) => setCrNewDueDate(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono"
                />
                <input
                  type="text"
                  value={crNotes}
                  onChange={(e) => setCrNotes(e.target.value)}
                  placeholder="Justification for client..."
                  className="sm:col-span-2 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCrForm(false)} className="px-3 py-1 rounded-lg border border-slate-700 text-slate-300 text-xs">
                  Cancel
                </button>
                <button type="submit" disabled={submittingCr} className="px-3.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs">
                  {submittingCr ? 'Sending...' : 'Send Change Request to Client'}
                </button>
              </div>
            </form>
          )}

          {Array.isArray(order.changeRequests) && order.changeRequests.length > 0 && (
            <div className="space-y-1.5">
              {order.changeRequests.map((cr) => (
                <div key={cr.id} className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div>
                    <span className="font-bold text-white">{cr.title}</span>
                    <span className="text-slate-400 ml-2 font-mono">+{cr.hours}h · +${cr.price} USD · Due {cr.newDueDate}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                    cr.status === 'accepted'
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : cr.status === 'declined'
                      ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  }`}>
                    {cr.status.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            {plan.tasks.map((task) => (
              <div
                key={task.id}
                className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-slate-800 font-mono text-[10px] flex items-center justify-center text-slate-300">
                      {task.orderIndex}
                    </span>
                    <div>
                      <div className="font-semibold text-white flex items-center gap-2">
                        <span>{task.title}</span>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                          {task.mode}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">Done condition: {task.doneCondition}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task.id)}
                      className={`text-[9px] font-mono px-2 py-0.5 rounded border transition-colors ${
                        task.completed
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                      }`}
                    >
                      {task.completed ? '✓ COMPLETED' : 'MARK DONE'}
                    </button>
                    <span className="font-mono text-cyan-400 text-xs">~{task.estimatedMinutes}m</span>
                  </div>
                </div>

                {task.mode === 'GUIDED' && task.clientGuidanceSteps && (
                  <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800 text-[11px] text-slate-300 space-y-1">
                    <span className="text-cyan-400 font-semibold">Guided Verification Steps (7A.1 Mode 2):</span>
                    <ul className="list-disc list-inside space-y-0.5 text-slate-400">
                      {task.clientGuidanceSteps.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-between pt-2">
            <button
              onClick={() => navigateStage(2)}
              className="px-3 py-1.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white"
            >
              Back
            </button>
            <button
              onClick={() => navigateStage(4)}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
            >
              <span>Proceed to Stage 4: Execute</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 4: EXECUTE & CHANGE LOG */}
      {activeStage === 4 && (
        <div className="space-y-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              Stage 4: Live Execution on Working Copies & Change Log
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRunServerEngine}
                disabled={runningEngineJob || order.noAi}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-[11px] flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${runningEngineJob ? 'animate-spin' : ''}`} />
                <span>{runningEngineJob ? 'Executing Engine...' : 'Execute Server Work Engine'}</span>
              </button>
              <button
                type="button"
                onClick={handleGenerateAiDraft}
                disabled={runningAiDraft || order.noAi}
                className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-[11px] flex items-center gap-1.5"
              >
                <Sparkles className={`w-3.5 h-3.5 ${runningAiDraft ? 'animate-spin' : ''}`} />
                <span>{order.noAi ? 'No-AI Requested' : runningAiDraft ? 'Synthesizing...' : 'Generate Draft via Gemini AI'}</span>
              </button>
              <button
                type="button"
                onClick={handleSaveDraftToServer}
                disabled={savingWorkState}
                className="px-3 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-bold text-[11px] flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingWorkState ? 'Saving...' : 'Save Working Copy'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-slate-400 font-semibold text-xs">
              Working Copy Content ({service.name}):
            </label>
            <textarea
              rows={8}
              value={outputContent}
              onChange={(e) => setOutputContent(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Change Log */}
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-3">
            <span className="text-slate-400 font-semibold text-xs">Execution Change Log:</span>
            <div className="space-y-1.5 max-h-36 overflow-y-auto font-mono text-[11px]">
              {changeLogs.map((log) => (
                <div key={log.id} className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-300">• {log.action}</span>
                  <span className="text-slate-500 text-[10px]">{log.timestamp}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddLog} className="flex gap-2 pt-1">
              <input
                type="text"
                value={newLogAction}
                onChange={(e) => setNewLogAction(e.target.value)}
                placeholder="Log change action (what was done and why)..."
                className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs"
              >
                Add Log
              </button>
            </form>
          </div>

          {/* Human Work Session Timer & Server Timesheet Logger */}
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-300 font-semibold text-xs flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>Human Work Session Timer &amp; Timesheet ({trackedMinutes}m logged)</span>
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-cyan-300 font-bold">
                  {String(Math.floor(timerSeconds / 60)).padStart(2, '0')}:
                  {String(timerSeconds % 60).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center gap-1 ${
                    timerRunning
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-cyan-500/15 border border-cyan-500/30 text-cyan-300'
                  }`}
                >
                  {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{timerRunning ? 'Pause Timer' : 'Start Session'}</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleLogTimesheet} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="number"
                min={1}
                max={2400}
                value={timerSeconds > 0 ? Math.max(1, Math.ceil(timerSeconds / 60)) : manualMinutes}
                onChange={(e) => {
                  setTimerSeconds(0);
                  setManualMinutes(e.target.value);
                }}
                placeholder="Mins"
                className="sm:col-span-2 bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-mono text-white"
              />
              <select
                value={workSessionTaskId}
                onChange={(e) => setWorkSessionTaskId(e.target.value)}
                className="sm:col-span-3 bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white"
              >
                <option value="">General Work</option>
                {executionTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    #{t.orderIndex} {t.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={workSessionNote}
                onChange={(e) => setWorkSessionNote(e.target.value)}
                placeholder="Describe human work completed this session..."
                className="sm:col-span-5 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                disabled={loggingTimesheet || !workSessionNote.trim()}
                className="sm:col-span-2 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-xs"
              >
                {loggingTimesheet ? 'Saving...' : 'Log Time'}
              </button>
            </form>

            {Array.isArray(order.timesheet) && order.timesheet.length > 0 && (
              <div className="space-y-1 max-h-28 overflow-y-auto font-mono text-[10px]">
                {order.timesheet.map((ts) => (
                  <div key={ts.id} className="px-2.5 py-1 rounded bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-slate-300 truncate">{ts.date} · {ts.note}</span>
                    <span className="text-emerald-400 font-bold shrink-0">{ts.minutes}m</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-between pt-2">
            <button
              onClick={() => navigateStage(3)}
              className="px-3 py-1.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white"
            >
              Back
            </button>
            <button
              onClick={() => navigateStage(5)}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
            >
              <span>Proceed to Stage 5: Checkpoint</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 5: CHECKPOINT */}
      {activeStage === 5 && (
        <div className="space-y-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
              <Eye className="w-4 h-4 text-cyan-400" />
              Stage 5: Progress Checkpoint (High-Risk or &gt;3hr Tasks)
            </h3>
            <span className="text-[11px] text-slate-400">Prevents costly rework</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-3 text-xs">
            <p className="text-slate-300 leading-relaxed">
              Formatted publication preview of the current working deliverable for review before final QA gate.
            </p>

            <MarkdownPreview markdown={outputContent} isDark={true} maxHeightClass="max-h-64" />

            <div className="flex items-center justify-between p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
              <span>Checkpoint Status:</span>
              <button
                type="button"
                onClick={async () => {
                  const nextVal = !checkpointApproved;
                  setCheckpointApproved(nextVal);
                  await saveOrderWorkState(order.orderId, { checkpointApproved: nextVal });
                }}
                className={`px-3 py-1 rounded-lg font-bold text-xs ${
                  checkpointApproved ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {checkpointApproved ? '✓ Client Approved / In Scope' : 'Pending Client Checkpoint'}
              </button>
            </div>
          </div>

          <div className="flex justify-between pt-2">
            <button
              onClick={() => navigateStage(4)}
              className="px-3 py-1.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white"
            >
              Back
            </button>
            <button
              onClick={() => navigateStage(6)}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
            >
              <span>Proceed to Stage 6: Quality Gate</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 6: QUALITY GATE (QC_CHECK) */}
      {activeStage === 6 && (
        <div className="space-y-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-cyan-400" />
              Stage 6: Quality Gate (QC_CHECK Checklist)
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRunAutomatedQcScan}
                className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 font-bold text-[11px] flex items-center gap-1.5"
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Run Automated QC Scan</span>
              </button>
              <span
                className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                  qualityGatePassed
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                }`}
              >
                {qualityGatePassed ? 'ALL CRITERIA PASSED' : 'CHECKLIST INCOMPLETE'}
              </span>
            </div>
          </div>

          {/* Universal Checklist */}
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
            <span className="text-slate-400 font-semibold text-xs uppercase font-mono">
              1. Universal Quality Checklist (7.0)
            </span>
            <div className="space-y-1.5">
              {UNIVERSAL_QUALITY_GATE.map((item) => (
                <label
                  key={item.id}
                  className="flex items-center gap-2 p-2 rounded-lg bg-slate-900/40 hover:bg-slate-900 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={!!universalChecks[item.id]}
                    onChange={(e) => {
                      const next = { ...universalChecks, [item.id]: e.target.checked };
                      setUniversalChecks(next);
                      void saveOrderWorkState(order.orderId, { universalChecks: next });
                    }}
                    className="rounded text-cyan-500 focus:ring-0 bg-slate-950 border-slate-700"
                  />
                  <span className="text-xs text-slate-300">{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Service-Specific Checklist */}
          {protocol && protocol.qualityGateItems.length > 0 && (
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
              <span className="text-slate-400 font-semibold text-xs uppercase font-mono">
                2. {protocol.serviceName} Specific Checklist
              </span>
              <div className="space-y-1.5">
                {protocol.qualityGateItems.map((item, idx) => {
                  const key = `SQ-${idx}`;
                  return (
                    <label
                      key={key}
                      className="flex items-center gap-2 p-2 rounded-lg bg-slate-900/40 hover:bg-slate-900 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={!!serviceChecks[key]}
                        onChange={(e) => {
                          const next = { ...serviceChecks, [key]: e.target.checked };
                          setServiceChecks(next);
                          void saveOrderWorkState(order.orderId, { serviceChecks: next });
                        }}
                        className="rounded text-cyan-500 focus:ring-0 bg-slate-950 border-slate-700"
                      />
                      <span className="text-xs text-slate-300">{item}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Formal Human Expert Checkup & Sign-Off Gate */}
          <div
            className={`p-4 rounded-xl border space-y-3 ${
              humanCheckupApprovedFresh
                ? 'bg-emerald-500/5 border-emerald-500/35'
                : effectiveCheckupStale || humanCheckup?.verdict === 'changes_requested'
                ? 'bg-amber-500/5 border-amber-500/35'
                : 'bg-slate-950/70 border-cyan-500/30'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-cyan-400" />
                <span className="text-white font-bold text-xs uppercase font-mono">
                  3. Human Expert Checkup &amp; Sign-Off
                </span>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold border ${
                  humanCheckupApprovedFresh
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : effectiveCheckupStale
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                    : humanCheckup?.verdict === 'changes_requested'
                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
              >
                {humanCheckupApprovedFresh
                  ? `APPROVED · ${humanCheckup!.score}/100`
                  : effectiveCheckupStale
                  ? 'STALE — RE-CHECK REQUIRED'
                  : humanCheckup?.verdict === 'changes_requested'
                  ? 'CHANGES REQUESTED'
                  : 'AWAITING HUMAN SIGN-OFF'}
              </span>
            </div>

            {effectiveCheckupStale && (
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px]">
                Draft content changed after the last checkup sign-off (fp: {humanCheckup?.draftFingerprint?.slice(0, 8)} → current: {draftFingerprint.slice(0, 8)}). Re-verify and approve below before Stage 7 delivery.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {(
                [
                  { key: 'scopeAligned', label: 'Deliverable matches agreed scope & order brief' },
                  { key: 'accuracyVerified', label: 'Facts, numbers, links & outputs verified by human' },
                  { key: 'privacyRedacted', label: 'No secrets, credentials, or unrelated client data' },
                  { key: 'formattingReviewed', label: 'Readability, layout & export formatting checked' },
                  { key: 'clientOwnedNeutral', label: 'Brand ownership rule respected (no stray branding)' },
                  { key: 'serviceChecklistComplete', label: 'All service-specific manual checks verified above' },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2 p-2 rounded-lg bg-slate-900/60 hover:bg-slate-900 cursor-pointer border border-slate-800/80"
                >
                  <input
                    type="checkbox"
                    checked={checkupItems[item.key]}
                    onChange={(e) => {
                      const nextVal = e.target.checked;
                      setCheckupItems((prev) => ({ ...prev, [item.key]: nextVal }));
                    }}
                    className="rounded text-emerald-500 focus:ring-0 bg-slate-950 border-slate-700"
                  />
                  <span className="text-[11px] text-slate-200">{item.label}</span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-4">
                <label className="block text-[10px] font-mono text-slate-400 mb-1">Reviewer Name *</label>
                <input
                  type="text"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="e.g. Owner / QA Lead"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div className="sm:col-span-8">
                <label className="block text-[10px] font-mono text-slate-400 mb-1">
                  Human Checkup Notes (required when requesting changes)
                </label>
                <input
                  type="text"
                  value={checkupNotes}
                  onChange={(e) => setCheckupNotes(e.target.value)}
                  placeholder="Summarize what you checked or exact fixes needed..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={submittingCheckup}
                onClick={() => handleSubmitHumanCheckup('changes_requested')}
                className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-bold text-[11px] disabled:opacity-50"
              >
                Request Changes (→ Stage 4)
              </button>
              <button
                type="button"
                disabled={submittingCheckup || !allHumanItemsChecked || !qualityGatePassed}
                onClick={() => handleSubmitHumanCheckup('approved')}
                className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] disabled:opacity-40 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{submittingCheckup ? 'Recording...' : 'Approve Human Checkup & Advance'}</span>
              </button>
            </div>

            {humanCheckupHistory.length > 0 && (
              <div className="pt-2 border-t border-slate-800/80 space-y-1">
                <div className="text-[10px] font-mono uppercase text-slate-400">Checkup Audit History</div>
                <div className="space-y-1 max-h-24 overflow-y-auto font-mono text-[10px]">
                  {humanCheckupHistory.map((hc) => (
                    <div key={hc.id} className="px-2 py-1 rounded bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-2">
                      <span className={hc.verdict === 'approved' ? 'text-emerald-300' : 'text-rose-300'}>
                        [{hc.verdict.toUpperCase()}] {hc.reviewerName} · {hc.score}/100
                        {hc.notes ? ` — ${hc.notes}` : ''}
                      </span>
                      <span className="text-slate-500 shrink-0">{new Date(hc.checkedAt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-between pt-2">
            <button
              onClick={() => navigateStage(5)}
              className="px-3 py-1.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white"
            >
              Back
            </button>
            <button
              onClick={() => {
                if (!qualityGatePassed) {
                  showToast('Quality Gate Incomplete', 'Run Automated QC Scan and verify all service-specific checks first.', 'warning');
                  return;
                }
                if (!humanCheckupApprovedFresh) {
                  showToast('Human Checkup Required', 'Submit and approve the Human Expert Checkup sign-off above before proceeding to Stage 7.', 'warning');
                  return;
                }
                navigateStage(7);
              }}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
            >
              <span>Proceed to Stage 7: Delivery</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 7: DELIVERY */}
      {activeStage === 7 && (
        <div className="space-y-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-cyan-400" />
              Stage 7: Production Deliverable Package
            </h3>
            <span className="text-[11px] font-mono text-cyan-400">File naming: [OrderID]_[Service]_[Version]</span>
          </div>

          {/* Section 7A.5 Completion Report & Delivery Inclusions */}
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-bold uppercase font-mono text-[11px] flex items-center gap-1.5">
                <FileCheck className="w-4 h-4 text-emerald-400" />
                <span>Completion Report (Section 7A.5)</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  const r = deliveryPkg.completionReport;
                  const text = `M R S COMPLETION REPORT
Order: ${r.orderId}
Service: ${r.serviceName}
Delivered At: ${new Date(r.deliveredAt).toLocaleString()}
Status: ${r.status}

1. WHAT WAS DELIVERED:
${r.whatWasDelivered.map((f) => `- ${f}`).join('\n')}

2. WHAT WAS DONE:
${r.whatWasDone.join('\n')}

3. WHAT WAS VERIFIED:
${r.whatWasVerified}

4. CLIENT TO-DO:
${r.clientToDo}

5. REVISION POLICY:
${r.revisionPolicy}

M R S – Professional Automation & Digital Services
Tagline: Automate. Deliver. Grow.`;
                  navigator.clipboard.writeText(text);
                  showToast('Completion Report Copied', 'Formatted completion report copied to clipboard', 'success');
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-slate-700 text-[10px] font-bold"
              >
                Copy Completion Report
              </button>
            </div>

            <div>
              <span className="text-slate-500 text-[10px] uppercase font-mono">2–3 Line Client Summary:</span>
              <p className="text-slate-200 text-xs mt-0.5 leading-relaxed">{deliveryPkg.twoToThreeLineSummary}</p>
            </div>

            <div>
              <span className="text-slate-500 text-[10px] uppercase font-mono">Deliverables in Bundle:</span>
              <div className="space-y-1.5 mt-1">
                {deliveryPkg.files.map((file, i) => (
                  <div key={i} className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-cyan-400 text-xs">{file.filename}</span>
                      {file.isClientDeliverable && (
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                          Brand-Neutral (Sec 11.3)
                        </span>
                      )}
                    </div>
                    <span className="text-slate-400 text-[10px]">{file.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <span className="text-slate-500 text-[10px] uppercase font-mono">Actions Taken (3–6 Bullets):</span>
              <ul className="list-disc list-inside space-y-0.5 text-slate-300 mt-1 text-[11px]">
                {deliveryPkg.actionsTakenLog.map((act, i) => (
                  <li key={i}>{act}</li>
                ))}
              </ul>
            </div>

            <div>
              <span className="text-slate-500 text-[10px] uppercase font-mono">Client To-Do:</span>
              <p className="text-slate-300 text-xs mt-0.5">{deliveryPkg.clientToDo}</p>
            </div>

            {/* Editable Section 7A.5 Delivery Note Fields */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="text-slate-400 text-[10px] uppercase font-mono">
                Customize Section 7A.5 Delivery Note (Optional — defaults used if blank):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <textarea
                  rows={2}
                  value={customWhatWasDone}
                  onChange={(e) => setCustomWhatWasDone(e.target.value)}
                  placeholder={deliveryPkg.actionsTakenLog.join(' | ')}
                  className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-[11px] text-white"
                />
                <textarea
                  rows={2}
                  value={customHowToUse}
                  onChange={(e) => setCustomHowToUse(e.target.value)}
                  placeholder={`How to use: ${deliveryPkg.clientToDo}`}
                  className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-[11px] text-white"
                />
                <input
                  type="text"
                  value={customKnownLimits}
                  onChange={(e) => setCustomKnownLimits(e.target.value)}
                  placeholder="Known limits / assumptions (if any)..."
                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-white"
                />
                <input
                  type="text"
                  value={customNextSteps}
                  onChange={(e) => setCustomNextSteps(e.target.value)}
                  placeholder={`Next steps: ${deliveryPkg.revisionPolicy}`}
                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-white"
                />
              </div>
            </div>

            {/* Direct Human Crafted Binary File Upload */}
            <div className="p-3 rounded-xl bg-slate-900/80 border border-cyan-500/30 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-cyan-300 font-bold text-xs flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Crafted Human File (.pdf, .docx, .xlsx, .csv, .svg, .png, .zip)</span>
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Up to 10 MB</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={uploadFileTitle}
                  onChange={(e) => setUploadFileTitle(e.target.value)}
                  placeholder="Deliverable title..."
                  className="sm:col-span-5 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
                <label className="sm:col-span-4 px-2.5 py-1.5 rounded-lg border border-dashed border-slate-700 bg-slate-950 hover:border-cyan-500 text-slate-300 text-[11px] cursor-pointer truncate text-center">
                  <span>{uploadFileName || 'Choose File...'}</span>
                  <input
                    type="file"
                    accept=".pdf,.docx,.doc,.xlsx,.csv,.json,.html,.md,.txt,.svg,.png,.jpg,.jpeg,.zip"
                    onChange={handlePickDeliverableFile}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  disabled={!uploadBase64 || uploadingFile}
                  onClick={handleUploadCraftedFile}
                  className="sm:col-span-3 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-bold text-xs"
                >
                  {uploadingFile ? 'Uploading...' : 'Upload & Deliver'}
                </button>
              </div>
            </div>

            {isClientOwnedDeliverable(canonicalServiceId) && (
              <div className="p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-[11px] leading-relaxed">
                <strong>Brand Identity Rule (Section 11.3):</strong> Client deliverables belong to the client. The M R S logo, colors, and tagline have been excluded from the client's working assets.
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveStage(6)}
                className="px-3 py-1.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white"
              >
                Back
              </button>
              <button
                type="button"
                disabled={downloadingReport}
                onClick={handleDownloadAToZReport}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 text-xs font-semibold"
              >
                {downloadingReport ? 'Exporting...' : 'Export A-to-Z Report (JSON)'}
              </button>
            </div>
            <button
              onClick={handleFinalDeliver}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Send className="w-4 h-4" />
              <span>Deliver Multi-Format Package (Status → DELIVERED)</span>
            </button>
          </div>
        </div>
      )}

      {/* STAGE 8: REVISION AND CLOSE */}
      {activeStage === 8 && (
        <div className="space-y-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Stage 8: Revision Management & Order Closure
            </h3>
            <span className="text-[11px] font-mono text-emerald-400">Status: {order.status}</span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800">
              <div>
                <span className="text-slate-400">In-Scope Revision Allowance:</span>
                <p className="font-bold text-white mt-0.5">2 free rounds within 7 days of delivery</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-xs">Used:</span>
                <span className="font-mono text-cyan-400 font-bold text-sm">{revisionCount} / 2</span>
                <button
                  type="button"
                  onClick={async () => {
                    const next = Math.min(2, revisionCount + 1);
                    setRevisionCount(next);
                    await saveOrderWorkState(order.orderId, {
                      revisionCount: next,
                      logEntry: { action: `Logged in-scope revision round ${next}/2`, reason: 'Stage 8 revision', operator: 'Owner Desk' },
                    });
                  }}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]"
                >
                  + Add Round
                </button>
              </div>
            </div>

            {order.deliveryAcceptedAt && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 space-y-1">
                <div className="font-bold">
                  ✓ Client Accepted Final Delivery ({new Date(order.deliveryAcceptedAt).toLocaleString()})
                </div>
                {order.accessRevokedConfirmed && (
                  <div className="text-[11px]">Temporary access revocation confirmed by client.</div>
                )}
                {order.deliveryFeedbackNote && (
                  <div className="text-[11px] text-slate-300">Note: {order.deliveryFeedbackNote}</div>
                )}
              </div>
            )}

            <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-300">
              <span>Retention Protocol: Sensitive client inputs archived after 30 days of closure.</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
            <button
              type="button"
              disabled={downloadingReport}
              onClick={handleDownloadAToZReport}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 text-xs font-semibold"
            >
              {downloadingReport ? 'Exporting...' : 'Export A-to-Z Audit Report (JSON)'}
            </button>
            {order.status !== 'CLOSED' && order.status !== 'Completed' ? (
              <button
                onClick={handleCloseOrder}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Close Order (Status → CLOSED)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Order Closed · Done</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Report Blocker / ON_HOLD Modal */}
      {showHoldModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="max-w-md w-full bg-slate-900 p-5 rounded-2xl border border-slate-700 space-y-4 text-xs">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Place Order ON_HOLD (Blocker Escalation)
            </h3>
            <p className="text-slate-300 text-xs">
              Per Section 7.0: <em>"Stuck or failing at any stage → write the exact blocker, set ON_HOLD, notify the owner, and tell the client honestly what is happening and the next update time."</em>
            </p>
            <div>
              <label className="block text-slate-400 mb-1">Exact Blocker Description *</label>
              <textarea
                rows={4}
                value={onHoldReason}
                onChange={(e) => setOnHoldReason(e.target.value)}
                placeholder="e.g. Awaiting client confirmation on database credentials or third-party API outage..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowHoldModal(false)}
                className="px-3 py-1.5 rounded-xl border border-slate-700 text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSetOnHold}
                className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
              >
                Confirm ON_HOLD
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
