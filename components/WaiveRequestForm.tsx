import React, { useState, useRef, useEffect } from 'react';
import { X, Plus, Trash2, ArrowRight, CheckCircle, AlertCircle, Lock, Calendar, Hash, ShieldCheck, FileText, QrCode, Download, Share2, Check, Edit2 } from 'lucide-react';
import { Button } from './Shared';

interface WaiveRequestFormProps {
  onClose: () => void;
}

const REGION_CITIES: Record<string, string[]> = {
  "الرياض": ["الرياض","الدرعية","الخرج","الدوادمي","المجمعة","القويعية","وادي الدواسر","الزلفي","شقراء","حوطة بني تميم","الأفلاج","السليل","ضرما","المزاحمية"],
  "مكة المكرمة": ["مكة المكرمة","جدة","الطائف","رابغ","خليص","الليث","القنفذة","العرضيات","الكامل"],
  "المدينة": ["المدينة المنورة","ينبع","العلا","بدر","الحناكية","خيبر"],
  "القصيم": ["بريدة","عنيزة","الرس","البكيرية","البدائع","المذنب","عيون الجواء","رياض الخبراء"],
  "الشرقية": ["الدمام","الخبر","الظهران","القطيف","الأحساء","الجبيل","الخفجي","حفر الباطن","بقيق","رأس تنورة"],
  "عسير": ["أبها","خميس مشيط","بيشة","محايل عسير","النماص","رجال ألمع"],
  "تبوك": ["تبوك","الوجه","ضباء","تيماء","أملج","حقل"],
  "حائل": ["حائل","بقعاء","الغزالة","الشنان"],
  "الحدود الشمالية": ["عرعر","رفحاء","طريف","العويقلية"],
  "جازان": ["جيزان","صبيا","أبو عريش","صامطة","بيش","الدرب"],
  "نجران": ["نجران","شرورة","حبونا","بدر الجنوب"],
  "الباحة": ["الباحة","بلجرشي","المندق","المخواة"],
  "الجوف": ["سكاكا","القريات","دومة الجندل","طبرجل"]
};

const BANKS = [
  "البنك الأهلي السعودي (SNB)", "مصرف الراجحي", "بنك الرياض", 
  "البنك السعودي البريطاني (ساب)", "البنك السعودي الفرنسي", "بنك البلاد", 
  "بنك الجزيرة", "بنك الإنماء", "بنك الخليج الدولي - السعودية", "جهة تمويلية أخرى"
];

const MODAL_CONTENT = {
  auth: {
    title: "تفويض ريفانس المالية",
    body: `أفوض أنا الموقع أدناه شركة ريفانس المالية، أو من يمثلها، بتمثيلي أمام الجهات التمويلية والبنوك وشركات التمويل في المملكة العربية السعودية.
    
    ويشمل هذا التفويض:
    1. الاستعلام عن سجلي الائتماني والاطلاع على التزاماتي المالية القائمة.
    2. تقديم طلبات الإعفاء، إعادة الجدولة، أو التسوية نيابة عني.
    3. تزويد الجهات التمويلية بالمستندات والتقارير الطبية أو الوظيفية اللازمة لدعم الطلب.
    4. استلام ما يخصني من قرارات أو خطابات أو مستندات صادرة من الجهات التمويلية في هذا الشأن.
    
    يعتبر هذا التفويض سارياً ومقتصراً على الغرض المذكور أعلاه لإنهاء إجراءات المعالجة المالية.`
  },
  terms: {
    title: "الشروط والأحكام",
    body: `1. صحة البيانات: يقر العميل بأن جميع البيانات والمستندات المرفقة صحيحة وحديثة، ويتحمل المسؤولية القانونية الكاملة في حال ثبوت خلاف ذلك.
    
    2. طبيعة الخدمة: تقوم ريفانس المالية بدور الاستشاري والوسيط لترتيب الملف وتقديمه للجهات التمويلية، ولا تضمن قبول طلب الإعفاء حيث يخضع ذلك لسياسات الجهة التمويلية والأنظمة المعمول بها.
    
    3. الخصوصية: تلتزم ريفانس بالحفاظ على سرية بيانات العميل ومستنداته وعدم مشاركتها إلا مع الجهات ذات العلاقة بمعالجة الطلب.
    
    4. التواصل: يوافق العميل على التواصل معه عبر الهاتف أو الواتساب لاستكمال النواقص أو إبلاغه بالمستجدات.`
  }
};

const WaiveRequestForm: React.FC<WaiveRequestFormProps> = ({ onClose }) => {
  const [requestId, setRequestId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedData, setSubmittedData] = useState<{fullName: string, nationalId: string, mobile: string, date: string} | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  
  const [region, setRegion] = useState('');
  const [products, setProducts] = useState([{ id: 1, type: '', amount: '' }]);
  const [documents, setDocuments] = useState([{ id: 1, type: '', file: null }]);
  const [totalAmount, setTotalAmount] = useState(0);

  // Modal State
  const [activeModal, setActiveModal] = useState<'auth' | 'terms' | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);

  // Signature logic
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  useEffect(() => {
    // Lock body scroll to ensure the form is fixed and stable
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    // Generate Request ID
    const now = new Date();
    const dd = String(now.getDate()).padStart(2,'0');
    const mm = String(now.getMonth()+1).padStart(2,'0');
    const yy = String(now.getFullYear()).slice(-2);
    const rand = Math.floor(100 + Math.random()*900);
    setRequestId(`RF-${dd}${mm}${yy}-${rand}`);
  }, []);

  useEffect(() => {
    // Calculate total
    const total = products.reduce((sum, p) => {
      // Remove commas before parsing
      const cleanAmount = p.amount.replace(/,/g, '');
      return sum + (parseFloat(cleanAmount) || 0);
    }, 0);
    setTotalAmount(total);
  }, [products]);

  // Signature Canvas Handling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#22042C';
    }

    const resizeCanvas = () => {
       const parent = canvas.parentElement;
       if(parent) {
         canvas.width = parent.clientWidth;
         canvas.height = 130;
         if (ctx) {
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#22042C';
         }
       }
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    setHasSignature(true);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    
    e.preventDefault(); // Prevent scrolling on touch
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasSignature(false);
    }
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>, id: number) => {
    const rawValue = e.target.value.replace(/,/g, '');
    
    // Allow empty string
    if (rawValue === '') {
        updateProduct(id, 'amount', '');
        return;
    }

    // Validate: only numbers and one dot allowed
    if (!/^\d*\.?\d*$/.test(rawValue)) return;

    // Format with commas
    const parts = rawValue.split('.');
    // Format integer part with commas
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    
    const formattedValue = parts.join('.');
    updateProduct(id, 'amount', formattedValue);
  };

  // Step 1: Capture data and show Confirmation Modal
  const handleInitialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasSignature) {
      alert('يرجى التوقيع في المربع المخصص قبل الإرسال.');
      return;
    }

    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);

    const data = {
        firstName: formData.get('firstName'),
        middleName: formData.get('middleName'),
        lastName: formData.get('lastName'),
        nationalId: formData.get('nationalId'),
        age: formData.get('age'),
        mobile: formData.get('mobile'),
        jobStatus: formData.get('jobStatus'),
        region: formData.get('region'),
        city: formData.get('city'),
        bank: formData.get('bank'),
        summary: formData.get('summary'),
    };

    setPreviewData(data);
    setShowConfirmModal(true);
  };

  // Step 2: Actual API Submission
  const handleFinalSubmit = async () => {
    setShowConfirmModal(false);
    setIsSubmitting(true);
    
    if (!formRef.current) return;

    const originalFormData = new FormData(formRef.current);
    
    // Capture data for success card
    const fName = originalFormData.get('firstName') as string;
    const mName = originalFormData.get('middleName') as string;
    const lName = originalFormData.get('lastName') as string;
    const nId = originalFormData.get('nationalId') as string;
    const mobile = originalFormData.get('mobile') as string;
    const currentDate = new Date().toLocaleDateString('en-GB'); // DD/MM/YYYY

    setSubmittedData({
        fullName: `${fName} ${mName} ${lName}`,
        nationalId: nId,
        mobile: mobile,
        date: currentDate
    });

    // Create parameters for Google Apps Script (e.parameter compatibility)
    // We use URLSearchParams to send data as application/x-www-form-urlencoded
    // This ensures that `e.parameter` in GAS is populated correctly.
    const params = new URLSearchParams();
    
    params.append('requestId', requestId);
    params.append('firstName', fName);
    params.append('middleName', mName);
    params.append('lastName', lName);
    params.append('fullName', `${fName} ${mName} ${lName}`);
    params.append('nationalId', nId);
    params.append('mobile', mobile);
    params.append('age', originalFormData.get('age') as string);
    params.append('jobStatus', originalFormData.get('jobStatus') as string);
    params.append('region', originalFormData.get('region') as string);
    params.append('city', originalFormData.get('city') as string);
    params.append('financialEntity', originalFormData.get('bank') as string);
    params.append('caseSummary', originalFormData.get('summary') as string || 'لا يوجد');

    // Note: Files cannot be sent via URLSearchParams to GAS simply. 
    // The provided GAS script only handles text fields (e.parameter).
    // So we only send the text data which triggers the email.

    try {
      // NOTE: Using Google Apps Script Web App URL provided by user
      const scriptURL = "PUT_WEB_APP_URL_HERE";

      // If the URL is still the placeholder, simulate success for testing purposes
      if (scriptURL.includes("PUT_WEB_APP_URL_HERE")) {
          await new Promise(resolve => setTimeout(resolve, 2000));
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setIsSuccess(true);
      } else {
          // Send to Google Apps Script
          await fetch(scriptURL, {
            method: "POST",
            body: params, // Send as x-www-form-urlencoded
            mode: 'no-cors',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            }
          });
          
          // With no-cors, we assume success if the fetch completes
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setIsSuccess(true);
      }
    } catch (error) {
      console.error(error);
      alert("حدث خطأ في الاتصال بالخادم.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadCard = async () => {
    if (!cardRef.current) return;
    // Check if html2canvas is loaded
    if ((window as any).html2canvas) {
      try {
        const canvas = await (window as any).html2canvas(cardRef.current, {
          scale: 4, // High resolution
          backgroundColor: null,
          useCORS: true,
          logging: false
        });
        const link = document.createElement('a');
        link.download = `Waive_Card_${requestId}.png`;
        link.href = canvas.toDataURL('image/png', 1.0);
        link.click();
      } catch (err) {
        console.error("Card generation failed", err);
        alert("تعذر حفظ البطاقة، يرجى المحاولة لاحقاً.");
      }
    } else {
      alert("جاري تحميل المكتبات، يرجى الانتظار قليلاً...");
    }
  };

  const addProduct = () => setProducts([...products, { id: Date.now(), type: '', amount: '' }]);
  const removeProduct = (id: number) => setProducts(products.filter(p => p.id !== id));
  const updateProduct = (id: number, field: 'type' | 'amount', value: string) => {
    setProducts(products.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const addDocument = () => setDocuments([...documents, { id: Date.now(), type: '', file: null }]);
  const removeDocument = (id: number) => setDocuments(documents.filter(d => d.id !== id));

  if (isSuccess) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#F5F4FA] dark:bg-[#06010a] overflow-y-auto overscroll-none">
        <div className="bg-white dark:bg-[#12031a] rounded-[24px] border border-gold/30 shadow-2xl p-6 sm:p-10 max-w-[650px] w-full text-center animate-in zoom-in duration-300 relative my-auto">
            
            <div className="mb-6">
                <div className="w-16 h-16 rounded-full bg-green-50 border border-green-100 flex items-center justify-center mx-auto mb-4 animate-in zoom-in duration-500 delay-150">
                    <CheckCircle className="text-green-600 w-8 h-8" strokeWidth={3} />
                </div>
                <h1 className="text-[20px] sm:text-[22px] font-extrabold text-brand dark:text-white mb-1">تم استلام طلبك بنجاح</h1>
                <p className="text-[12px] sm:text-[13px] text-muted dark:text-gray-400">يمكنك حفظ بطاقة الطلب التالية لمتابعة حالتك</p>
            </div>

            {/* Card Wrapper (Right-Aligned Data) */}
            <div className="flex justify-center mb-8 perspective-1000">
                <div ref={cardRef} 
                     className="relative w-full max-w-[340px] sm:max-w-[420px] aspect-[1.586/1] rounded-[24px] overflow-hidden shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] select-none text-right border-[1px] border-[#C7A969]/50 bg-[#150016]"
                     dir="rtl"
                >
                    {/* Background Gradients/Texture */}
                    <div className="absolute inset-0 bg-[#150016]">
                        <div className="absolute top-[-50%] left-[-20%] w-[80%] h-[100%] bg-[#3b0e49] rounded-full blur-[90px] opacity-40"></div>
                        <div className="absolute bottom-[-30%] right-[-20%] w-[80%] h-[100%] bg-[#3b0e49] rounded-full blur-[90px] opacity-40"></div>
                        {/* Noise Texture */}
                        <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]"></div>
                    </div>

                    <div className="flex flex-col justify-between h-full p-5 relative z-10">
                        
                        {/* Header Row */}
                        <div className="flex justify-between items-start">
                             {/* Tag Left - Enhanced Visuals */}
                             <div className="border border-[#C7A969]/50 rounded-full px-4 py-1.5 bg-[#C7A969]/10 backdrop-blur-md">
                                <span className="text-[#C7A969] text-[10px] sm:text-[11px] font-bold">بطاقة طلب إعفاء</span>
                             </div>
                             
                             {/* Logo Right */}
                             <div>
                                <h2 className="text-[#C7A969] font-extrabold text-[16px] sm:text-[18px] tracking-wider leading-none mb-0.5 uppercase font-sans">RIFANIS</h2>
                                <p className="text-[#888] text-[8px] sm:text-[9px] tracking-[0.35em] font-medium uppercase text-left">FINANCIAL</p>
                             </div>
                        </div>

                        {/* Body - Right Aligned Info Stack */}
                        <div className="flex flex-col gap-3 text-right mt-8 pr-1 relative z-10">
                            
                            {/* Name */}
                            <div>
                                <p className="text-[#7A7288] text-[8px] sm:text-[9px] font-bold mb-0.5">الاسم الكامل</p>
                                <p className="text-white text-[13px] sm:text-[15px] font-bold leading-tight">
                                    {submittedData?.fullName}
                                </p>
                            </div>

                            {/* ID */}
                            <div>
                                <p className="text-[#7A7288] text-[8px] sm:text-[9px] font-bold mb-0.5">رقم الهوية</p>
                                <p className="text-white text-[13px] sm:text-[15px] font-bold font-mono tracking-wide leading-tight">
                                    {submittedData?.nationalId}
                                </p>
                            </div>

                            {/* Mobile */}
                            <div>
                                <p className="text-[#7A7288] text-[8px] sm:text-[9px] font-bold mb-0.5">رقم الجوال</p>
                                <p className="text-white text-[13px] sm:text-[15px] font-bold font-mono tracking-wide dir-ltr leading-tight">
                                    {submittedData?.mobile}
                                </p>
                            </div>

                            {/* Request ID - Enhanced Visibility */}
                            <div>
                                <p className="text-[#C7A969] text-[10px] sm:text-[11px] font-bold mb-0.5">رقم الطلب</p>
                                <p className="text-white text-[16px] sm:text-[18px] font-bold font-mono tracking-wide leading-tight drop-shadow-md">
                                    {requestId}
                                </p>
                            </div>

                        </div>
                    </div>
                    
                </div>
            </div>

            {/* Buttons */}
            <div className="flex flex-col gap-3 max-w-[340px] sm:max-w-[420px] mx-auto">
                <Button onClick={handleDownloadCard} variant="outline" className="w-full h-10 sm:h-11 gap-2 border-gold/40 text-brand dark:text-gold hover:bg-[#FFFBF2] dark:hover:bg-white/5 font-bold rounded-[12px] text-[12px] sm:text-[13px]">
                    <Download size={16} />
                    <span>حفظ البطاقة كصورة</span>
                </Button>

                <Button onClick={onClose} className="w-full h-10 sm:h-11 bg-brand text-gold hover:bg-brand/90 font-bold rounded-[12px] text-[12px] sm:text-[13px] shadow-lg border-none">
                    العودة للرئيسية
                </Button>
            </div>

        </div>
      </div>
    );
  }

  return (
    <>
    <div className="fixed inset-0 z-[100] bg-[#F5F4FA] overflow-y-auto overflow-x-hidden animate-in slide-in-from-bottom duration-300 overscroll-none">
      {/* Top Bar */}
      <div className="sticky top-0 left-0 right-0 bg-white/80 backdrop-blur-md border-b border-gold/30 h-[60px] flex items-center justify-between px-4 z-50 shadow-sm">
        <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 text-brand">
          <ArrowRight size={20} />
        </button>
        <span className="text-[14px] font-extrabold text-brand">نموذج طلب الإعفاء</span>
        <div className="w-10"></div> {/* Spacer */}
      </div>

      <div className="max-w-[980px] mx-auto px-4 py-6 pb-12">
        <form 
            id="waiverForm"
            ref={formRef} 
            onSubmit={handleInitialSubmit} 
            action="PUT_WEB_APP_URL_HERE"
            method="POST"
            className="bg-white rounded-[16px] border border-gold/45 shadow-[0_18px_45px_rgba(0,0,0,0.06)] p-5 sm:p-8" 
            encType="multipart/form-data"
        >
          
          <div className="mb-6 border-b border-gray-100 pb-4">
             <h1 className="text-[20px] font-extrabold text-brand mb-3">بيانات الطلب الأساسية</h1>
             
             {/* Request ID Display - New Location */}
             <div className="inline-flex items-center gap-2 bg-[#FFFBF2] px-3 py-1.5 rounded-[10px] border border-gold/30 mb-2">
                <span className="text-[12px] text-muted font-bold">رقم الطلب:</span>
                <span className="text-[14px] font-mono font-bold text-brand tracking-wider">{requestId}</span>
             </div>

             <p className="text-[10px] text-muted mt-1 whitespace-nowrap overflow-hidden text-ellipsis">يرجى تعبئة جميع البيانات المطلوبة بدقة لضمان سرعة معالجة الطلب.</p>
          </div>

          <div className="grid grid-cols-12 gap-3 mb-6">
             {/* Name */}
             <div className="col-span-12">
               <label className="block text-[12px] font-bold text-brand mb-1.5">الاسم الثلاثي <span className="text-red-500">*</span></label>
               <div className="flex gap-2">
                 <input type="text" name="firstName" placeholder="الأول" required className="w-full p-2.5 rounded-[12px] border border-gold/30 text-[16px] sm:text-[13px] focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none" />
                 <input type="text" name="middleName" placeholder="الأب" required className="w-full p-2.5 rounded-[12px] border border-gold/30 text-[16px] sm:text-[13px] focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none" />
                 <input type="text" name="lastName" placeholder="العائلة" required className="w-full p-2.5 rounded-[12px] border border-gold/30 text-[16px] sm:text-[13px] focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none" />
               </div>
             </div>
             
             {/* Age & ID Row */}
             <div className="col-span-8 sm:col-span-9">
                <label className="block text-[12px] font-bold text-brand mb-1.5">رقم الهوية <span className="text-red-500">*</span></label>
                <input 
                    type="tel" 
                    name="nationalId" 
                    required 
                    maxLength={10}
                    className="w-full p-2.5 rounded-[12px] border border-gold/30 text-[16px] sm:text-[13px] focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none dir-ltr text-right font-mono" 
                    placeholder="10 أرقام" 
                    onInput={(e) => e.currentTarget.value = e.currentTarget.value.replace(/[^0-9]/g, '')}
                    inputMode="numeric"
                />
             </div>
             <div className="col-span-4 sm:col-span-3">
                <label className="block text-[12px] font-bold text-brand mb-1.5">العمر <span className="text-red-500">*</span></label>
                <input 
                    type="tel" 
                    name="age" 
                    required 
                    maxLength={3}
                    className="w-full p-2.5 rounded-[12px] border border-gold/30 text-[16px] sm:text-[13px] focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none dir-ltr text-right" 
                    placeholder="سنوات" 
                    onInput={(e) => e.currentTarget.value = e.currentTarget.value.replace(/[^0-9]/g, '')}
                    inputMode="numeric"
                />
             </div>

             {/* Mobile & Job Row */}
             <div className="col-span-6">
                <label className="block text-[12px] font-bold text-brand mb-1.5">رقم الجوال <span className="text-red-500">*</span></label>
                <input 
                    type="tel" 
                    name="mobile" 
                    required 
                    maxLength={10}
                    className="w-full p-2.5 rounded-[12px] border border-gold/30 text-[16px] sm:text-[13px] focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none dir-ltr text-right font-mono" 
                    placeholder="05..." 
                    onInput={(e) => e.currentTarget.value = e.currentTarget.value.replace(/[^0-9]/g, '')}
                    inputMode="numeric"
                />
             </div>
             <div className="col-span-6">
                <label className="block text-[12px] font-bold text-brand mb-1.5">الحالة الوظيفية <span className="text-red-500">*</span></label>
                <select name="jobStatus" required className="w-full p-2.5 rounded-[12px] border border-gold/30 text-[16px] sm:text-[13px] focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none bg-white">
                  <option value="">اختر الحالة</option>
                  <option value="موظف حكومي">موظف حكومي</option>
                  <option value="موظف قطاع خاص">موظف قطاع خاص</option>
                  <option value="متقاعد">متقاعد</option>
                  <option value="لا يوجد عمل">لا يوجد عمل</option>
                </select>
             </div>

             {/* Region & City Row */}
             <div className="col-span-6">
                <label className="block text-[12px] font-bold text-brand mb-1.5">المنطقة <span className="text-red-500">*</span></label>
                <select 
                   name="region" 
                   value={region} 
                   onChange={(e) => setRegion(e.target.value)}
                   required 
                   className="w-full p-2.5 rounded-[12px] border border-gold/30 text-[16px] sm:text-[13px] focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none bg-white"
                >
                  <option value="">اختر المنطقة</option>
                  {Object.keys(REGION_CITIES).map(r => <option key={r} value={r}>{r}</option>)}
                </select>
             </div>
             <div className="col-span-6">
                <label className="block text-[12px] font-bold text-brand mb-1.5">المدينة <span className="text-red-500">*</span></label>
                <select name="city" required className="w-full p-2.5 rounded-[12px] border border-gold/30 text-[16px] sm:text-[13px] focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none bg-white">
                  <option value="">اختر المدينة</option>
                  {region && REGION_CITIES[region]?.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
             </div>

             {/* Bank */}
             <div className="col-span-12">
                <label className="block text-[12px] font-bold text-brand mb-1.5">الجهة المالية <span className="text-red-500">*</span></label>
                <select name="bank" required className="w-full p-2.5 rounded-[12px] border border-gold/30 text-[16px] sm:text-[13px] focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none bg-white">
                  <option value="">اختر البنك أو الجهة التمويلية</option>
                  {BANKS.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
             </div>
          </div>

          {/* Products Section */}
          <div className="mt-8 mb-6 bg-gradient-to-b from-white to-[#FCFAF4] rounded-[16px] border border-gold/30 p-4 shadow-inner">
             <div className="flex justify-between items-center mb-3">
               <h3 className="text-[14px] font-bold text-brand">المنتجات التمويلية</h3>
               <button type="button" onClick={addProduct} className="flex items-center gap-1 text-[11px] text-brand bg-white border border-gold/40 px-3 py-1.5 rounded-full hover:bg-gold/10 transition-colors">
                 <Plus size={12} />
                 إضافة منتج
               </button>
             </div>
             
             <div className="space-y-3">
               {products.map((product, idx) => (
                 <div key={product.id} className="flex flex-wrap gap-2 items-end animate-in fade-in slide-in-from-right-2">
                    <div className="flex-1 min-w-[140px]">
                      <label className="block text-[10px] font-bold text-muted mb-1">نوع المنتج</label>
                      <select 
                        name={`productType_${idx}`}
                        required
                        value={product.type}
                        onChange={(e) => updateProduct(product.id, 'type', e.target.value)}
                        className="w-full p-2 rounded-[10px] border border-gold/20 text-[16px] sm:text-[12px] bg-white"
                      >
                         <option value="">اختر النوع</option>
                         <option value="تمويل شخصي">تمويل شخصي</option>
                         <option value="تمويل عقاري">تمويل عقاري</option>
                         <option value="التمويل التأجيري">التمويل التأجيري</option>
                         <option value="بطاقة ائتمانية">بطاقة ائتمانية</option>
                      </select>
                    </div>
                    <div className="flex-1 min-w-[120px]">
                      <label className="block text-[10px] font-bold text-muted mb-1">المبلغ المتبقي</label>
                      <input 
                        type="text"
                        inputMode="decimal"
                        name={`productAmount_${idx}`}
                        required
                        value={product.amount}
                        onChange={(e) => handleAmountChange(e, product.id)}
                        className="w-full p-2 rounded-[10px] border border-gold/20 text-[16px] sm:text-[12px]" 
                        placeholder="0.00"
                      />
                    </div>
                    {products.length > 1 && (
                      <button type="button" onClick={() => removeProduct(product.id)} className="mb-1 p-2 text-red-400 hover:text-red-600">
                        <Trash2 size={16} />
                      </button>
                    )}
                 </div>
               ))}
             </div>

             <div className="mt-4 pt-3 border-t border-gold/10 flex justify-between items-center">
                <span className="text-[12px] text-muted font-bold">المجموع الكلي:</span>
                <span className="text-[14px] font-extrabold text-brand tabular-nums">{totalAmount.toLocaleString()} ر.س</span>
             </div>
          </div>

          {/* Summary */}
          <div className="mb-6">
            <label className="block text-[12px] font-bold text-brand mb-1.5">ملخص الحالة (اختياري)</label>
            <textarea name="summary" className="w-full p-3 rounded-[14px] border border-gold/30 text-[16px] sm:text-[13px] focus:border-gold focus:ring-1 focus:ring-gold/30 outline-none min-h-[80px]" placeholder="اكتب نبذة مختصرة عن سبب طلب الإعفاء..."></textarea>
          </div>

          {/* Files */}
          <div className="mb-6">
             <div className="flex justify-between items-center mb-2">
               <label className="text-[12px] font-bold text-brand">المرفقات الداعمة</label>
               <button type="button" onClick={addDocument} className="text-[11px] text-gold underline hover:text-brand">
                 + إضافة مرفق
               </button>
             </div>
             <div className="space-y-2">
                {documents.map((doc, idx) => (
                   <div key={doc.id} className="flex gap-2 items-center">
                      <select name={`docType_${idx}`} className="w-1/3 p-2 rounded-[10px] border border-gold/20 text-[16px] sm:text-[11px] bg-white">
                         <option value="تقرير طبي">تقرير طبي</option>
                         <option value="قرار اللجنة الطبية">قرار اللجنة الطبية</option>
                         <option value="قرار انهاء الخدمة">قرار انهاء الخدمة</option>
                         <option value="مشهد تقييم إعاقه">مشهد تقييم إعاقه</option>
                         <option value="مشهد الضمان الإجتماعي">مشهد الضمان الإجتماعي</option>
                         <option value="قرار طبي">قرار طبي</option>
                         <option value="مستند آخر">مستند آخر</option>
                      </select>
                      <input type="file" name={`docFile_${idx}`} className="flex-1 text-[11px] text-muted" />
                      {documents.length > 1 && (
                        <button type="button" onClick={() => removeDocument(doc.id)} className="text-red-400">
                          <Trash2 size={14} />
                        </button>
                      )}
                   </div>
                ))}
             </div>
          </div>

          {/* Improved Consent Section */}
          <div className="mb-6 space-y-3 bg-[#F9F9F9] p-4 rounded-[16px] border border-gray-100">
             <h3 className="text-[13px] font-bold text-brand mb-2 flex items-center gap-2">
                <ShieldCheck size={16} className="text-gold"/>
                التعهدات والموافقات
             </h3>
             
             {/* Auth Consent */}
             <label className="flex gap-3 items-start p-3 rounded-[12px] bg-white border border-gray-200 hover:border-gold/50 cursor-pointer transition-all shadow-sm group">
                <div className="relative flex items-center justify-center mt-0.5">
                    <input type="checkbox" required className="peer appearance-none w-5 h-5 rounded-[6px] border-2 border-gray-300 checked:bg-gold checked:border-gold transition-colors shrink-0" />
                    <Check size={14} className="absolute text-white opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" strokeWidth={3} />
                </div>
                <span className="text-[12px] text-gray-600 leading-relaxed select-none group-hover:text-gray-900 transition-colors flex-1">
                  أوافق على <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setActiveModal('auth'); }} className="text-gold font-bold hover:underline relative z-10">تفويض ريفانس المالية</button> بالاطلاع على المستندات ودراسة الحالة. <span className="text-red-500">*</span>
                </span>
             </label>

             {/* Terms Consent */}
             <label className="flex gap-3 items-start p-3 rounded-[12px] bg-white border border-gray-200 hover:border-gold/50 cursor-pointer transition-all shadow-sm group">
                <div className="relative flex items-center justify-center mt-0.5">
                    <input type="checkbox" required className="peer appearance-none w-5 h-5 rounded-[6px] border-2 border-gray-300 checked:bg-gold checked:border-gold transition-colors shrink-0" />
                    <Check size={14} className="absolute text-white opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" strokeWidth={3} />
                </div>
                <span className="text-[12px] text-gray-600 leading-relaxed select-none group-hover:text-gray-900 transition-colors flex-1">
                  أوافق على <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setActiveModal('terms'); }} className="text-gold font-bold hover:underline relative z-10">الشروط والأحكام</button>. <span className="text-red-500">*</span>
                </span>
             </label>

             {/* Data Validity Consent */}
             <label className="flex gap-3 items-start p-3 rounded-[12px] bg-white border border-gray-200 hover:border-gold/50 cursor-pointer transition-all shadow-sm group">
                <div className="relative flex items-center justify-center mt-0.5">
                    <input type="checkbox" required className="peer appearance-none w-5 h-5 rounded-[6px] border-2 border-gray-300 checked:bg-gold checked:border-gold transition-colors shrink-0" />
                    <Check size={14} className="absolute text-white opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" strokeWidth={3} />
                </div>
                <span className="text-[12px] text-gray-600 leading-relaxed select-none group-hover:text-gray-900 transition-colors flex-1">
                  أتعهد بصحة جميع البيانات المدخلة والمرفقات. <span className="text-red-500">*</span>
                </span>
             </label>
          </div>

          {/* Signature */}
          <div className="mb-8">
             <div className="flex justify-between items-end mb-1.5">
                <label className="text-[12px] font-bold text-brand">التوقيع الإلكتروني <span className="text-red-500">*</span></label>
                <button type="button" onClick={clearSignature} className="text-[10px] text-red-500 hover:underline">مسح التوقيع</button>
             </div>
             <div className="border border-gold/60 rounded-[12px] overflow-hidden bg-white shadow-inner touch-none h-[130px]">
                <canvas
                  ref={canvasRef}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-full cursor-crosshair"
                />
             </div>
             <p className="text-[10px] text-muted mt-1 text-center">يرجى التوقيع داخل المربع باستخدام الإصبع أو المؤشر</p>
          </div>

          {/* Submit Actions */}
          <div className="flex flex-col gap-3 pt-4 border-t border-gold/30">
             <div className="flex gap-3">
               <Button type="button" variant="ghost" onClick={onClose} className="flex-1">إلغاء</Button>
               <Button type="submit" disabled={isSubmitting} className="flex-[2] bg-gold-gradient text-brand font-bold shadow-lg hover:shadow-xl disabled:opacity-70 disabled:cursor-not-allowed">
                 إرسال الطلب
               </Button>
             </div>
          </div>

        </form>
      </div>
    </div>

    {/* Confirmation Modal */}
    {showConfirmModal && previewData && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in" onClick={() => setShowConfirmModal(false)} />
            
            <div className="relative w-full max-w-lg bg-white rounded-[20px] shadow-2xl border border-gold/40 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
                
                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b border-gray-100 bg-gray-50/50 rounded-t-[20px]">
                    <div className="flex items-center gap-2 text-brand">
                        <CheckCircle size={20} className="text-gold" />
                        <h3 className="text-[16px] font-bold">مراجعة وتأكيد البيانات</h3>
                    </div>
                    <button onClick={() => setShowConfirmModal(false)} className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-colors">
                        <X size={18} />
                    </button>
                </div>

                {/* Content */}
                <div className="overflow-y-auto p-6 space-y-4 custom-scrollbar">
                    <div className="bg-[#FFFBF2] border border-gold/20 p-3 rounded-lg text-[11px] text-brand/80 text-center mb-4">
                        يرجى التأكد من صحة البيانات المدخلة قبل الإرسال النهائي لضمان عدم رفض الطلب.
                    </div>

                    {/* Personal Info Grid */}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-4">
                        <div>
                            <span className="text-[10px] text-muted block mb-1">الاسم الكامل</span>
                            <div className="text-[12px] font-bold text-brand">{`${previewData.firstName} ${previewData.middleName} ${previewData.lastName}`}</div>
                        </div>
                        <div>
                            <span className="text-[10px] text-muted block mb-1">رقم الهوية</span>
                            <div className="text-[12px] font-bold text-brand font-mono">{previewData.nationalId}</div>
                        </div>
                        <div>
                            <span className="text-[10px] text-muted block mb-1">رقم الجوال</span>
                            <div className="text-[12px] font-bold text-brand dir-ltr text-right">{previewData.mobile}</div>
                        </div>
                        <div>
                            <span className="text-[10px] text-muted block mb-1">العمر</span>
                            <div className="text-[12px] font-bold text-brand">{previewData.age} سنة</div>
                        </div>
                        <div>
                            <span className="text-[10px] text-muted block mb-1">المنطقة / المدينة</span>
                            <div className="text-[12px] font-bold text-brand">{previewData.region} - {previewData.city}</div>
                        </div>
                        <div>
                            <span className="text-[10px] text-muted block mb-1">الحالة الوظيفية</span>
                            <div className="text-[12px] font-bold text-brand">{previewData.jobStatus}</div>
                        </div>
                    </div>

                    <div className="border-t border-gray-100 my-2"></div>

                    {/* Financial Info */}
                    <div>
                        <span className="text-[10px] text-muted block mb-1">الجهة المالية</span>
                        <div className="text-[12px] font-bold text-brand">{previewData.bank}</div>
                    </div>

                    <div>
                        <span className="text-[10px] text-muted block mb-1">المنتجات التمويلية</span>
                        <div className="bg-gray-50 rounded-lg p-2 border border-gray-100 space-y-1">
                            {products.map((p, idx) => (
                                <div key={idx} className="flex justify-between text-[11px]">
                                    <span className="text-gray-600">{p.type}</span>
                                    <span className="font-bold text-brand">{p.amount} ر.س</span>
                                </div>
                            ))}
                            <div className="border-t border-gray-200 pt-1 mt-1 flex justify-between text-[11px] font-bold">
                                <span>الإجمالي</span>
                                <span className="text-gold">{totalAmount.toLocaleString()} ر.س</span>
                            </div>
                        </div>
                    </div>

                    {previewData.summary && (
                        <div>
                            <span className="text-[10px] text-muted block mb-1">ملخص الحالة</span>
                            <div className="text-[11px] text-gray-600 bg-gray-50 p-2 rounded-lg border border-gray-100 leading-relaxed">
                                {previewData.summary}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="p-4 border-t border-gray-100 bg-gray-50/50 rounded-b-[20px] flex gap-3">
                    <Button 
                        onClick={() => setShowConfirmModal(false)} 
                        variant="outline" 
                        className="flex-1 bg-white border-gray-300 text-gray-600 hover:bg-gray-50 hover:text-brand"
                    >
                        <Edit2 size={14} className="ml-2" />
                        تعديل البيانات
                    </Button>
                    <Button 
                        onClick={handleFinalSubmit} 
                        disabled={isSubmitting}
                        className="flex-[2] bg-gold-gradient text-brand font-bold shadow-lg"
                    >
                        {isSubmitting ? 'جاري الإرسال...' : 'تأكيد وإرسال الطلب'}
                        {!isSubmitting && <Check size={16} className="mr-1" />}
                    </Button>
                </div>
            </div>
        </div>
    )}

    {/* Content Modal (Terms / Auth) */}
    {activeModal && (
      <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
        {/* Backdrop */}
        <div 
          className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in"
          onClick={() => setActiveModal(null)}
        />
        
        {/* Modal Card */}
        <div className="relative w-full max-w-lg bg-white rounded-[20px] shadow-2xl flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-200">
           {/* Header */}
           <div className="flex items-center justify-between p-4 border-b border-gray-100">
             <div className="flex items-center gap-2 text-brand">
               <FileText size={18} className="text-gold" />
               <h3 className="text-[16px] font-bold">{MODAL_CONTENT[activeModal].title}</h3>
             </div>
             <button onClick={() => setActiveModal(null)} className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center hover:bg-gray-100 transition-colors">
               <X size={18} className="text-muted" />
             </button>
           </div>
           
           {/* Content */}
           <div className="overflow-y-auto p-6 text-[13px] leading-7 text-gray-600 whitespace-pre-wrap">
             {MODAL_CONTENT[activeModal].body}
           </div>

           {/* Footer */}
           <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-[20px] flex justify-end">
             <Button onClick={() => setActiveModal(null)} className="px-6 h-9">
               إغلاق
             </Button>
           </div>
        </div>
      </div>
    )}
    </>
  );
};

export default WaiveRequestForm;