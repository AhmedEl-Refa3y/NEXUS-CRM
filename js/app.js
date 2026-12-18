/* NEXUS CRM 2.0 — Static client-side CRM */
(() => {
  'use strict';
  const KEYS = { customers:'nexus_customers_v2', leads:'nexus_leads_v2', tasks:'nexus_tasks_v2', activities:'nexus_activities_v2', settings:'nexus_settings_v2' };
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const money = n => new Intl.NumberFormat('ar-EG',{style:'currency',currency:'EGP',maximumFractionDigits:0}).format(Number(n)||0);
  const date = d => d ? new Date(d+'T00:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'short',year:'numeric'}) : '—';
  const dt = d => d ? new Date(d).toLocaleDateString('ar-EG',{day:'numeric',month:'short',year:'numeric'}) : '—';
  const today = () => new Date().toISOString().slice(0,10);
  const id = prefix => prefix+'_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8);
  const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const read = key => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } };
  const write = (key,data) => localStorage.setItem(key,JSON.stringify(data));
  const get = key => read(KEYS[key]);
  const save = (key,data) => write(KEYS[key],data);
  let page='dashboard', customerFilters={search:'',status:'',category:'',page:1,perPage:8}, charts={};

  const seed = () => {
    if (!localStorage.getItem(KEYS.customers)) {
      const names=[['أحمد محمد علي','ahmed@example.com','01001234567','individual','active',15000,'القاهرة'],['شركة النور للتجارة','info@alnoor.com','01012345678','company','vip',42000,'الإسكندرية'],['سارة عبد الرحمن','sara@example.com','01023456789','individual','active',8500,'الجيزة'],['محمد إبراهيم','m.ibrahim@example.com','01034567890','individual','inactive',3200,'المنصورة'],['تكنو سوفت','contact@technosoft.com','01045678901','company','vip',65000,'القاهرة'],['نور الهدى','nour@example.com','01056789012','individual','active',6700,'طنطا']];
      save('customers',names.map((a,i)=>({id:id('cus'),fullName:a[0],email:a[1],phone:a[2],category:a[3],status:a[4],balance:a[5],city:a[6],country:'مصر',company:a[3]==='company'?a[0]:'',address:'',notes:'',createdAt:new Date(Date.now()-(i*8+2)*86400000).toISOString(),updatedAt:new Date().toISOString()})));
    }
    if (!localStorage.getItem(KEYS.leads)) save('leads',[
      {id:id('lead'),title:'تطوير موقع الشركة',customerName:'شركة النور للتجارة',email:'info@alnoor.com',phone:'01012345678',source:'referral',stage:'proposal',value:45000,closeDate:today(),notes:'إرسال العرض الفني والمالي'},
      {id:id('lead'),title:'نظام إدارة المخزون',customerName:'تكنو سوفت',email:'contact@technosoft.com',phone:'01045678901',source:'website',stage:'negotiation',value:78000,closeDate:today(),notes:'مراجعة نطاق العمل'},
      {id:id('lead'),title:'صفحة هبوط إعلانية',customerName:'سارة عبد الرحمن',email:'sara@example.com',phone:'01023456789',source:'social',stage:'contacted',value:12000,closeDate:today(),notes:''},
      {id:id('lead'),title:'متجر إلكتروني',customerName:'عميل محتمل',email:'',phone:'',source:'ads',stage:'new',value:30000,closeDate:today(),notes:''}
    ]);
    if (!localStorage.getItem(KEYS.tasks)) save('tasks',[
      {id:id('task'),title:'متابعة عرض سعر شركة النور',customer:'شركة النور للتجارة',due:today(),priority:'high',status:'open',notes:'التأكد من استلام العرض'},
      {id:id('task'),title:'الاتصال بسارة بخصوص المشروع',customer:'سارة عبد الرحمن',due:today(),priority:'medium',status:'open',notes:''},
      {id:id('task'),title:'إرسال ملف الأعمال',customer:'تكنو سوفت',due:new Date(Date.now()+86400000).toISOString().slice(0,10),priority:'low',status:'open',notes:''}
    ]);
    if (!localStorage.getItem(KEYS.activities)) save('activities',[
      {id:id('act'),customer:'شركة النور للتجارة',type:'call',title:'مكالمة متابعة',details:'تم مناقشة احتياجات الموقع والاتفاق على إرسال عرض سعر.',createdAt:new Date(Date.now()-3600000).toISOString()},
      {id:id('act'),customer:'سارة عبد الرحمن',type:'meeting',title:'اجتماع تعريفي',details:'عرض الخدمات ومناقشة الجدول الزمني المتوقع.',createdAt:new Date(Date.now()-86400000).toISOString()}
    ]);
    if (!localStorage.getItem(KEYS.settings)) write(KEYS.settings,{theme:'light'});
  };

  const toast = (msg,type='success') => {
    const box=document.createElement('div'); box.className='toast '+type; box.textContent=msg; $('#toastContainer').append(box); setTimeout(()=>box.remove(),3200);
  };
  const empty = (title,desc='لا توجد بيانات لعرضها حالياً') => `<div class="empty-state"><i class="fa-regular fa-folder-open"></i><strong>${title}</strong><p>${desc}</p></div>`;
  const initials = name => (name||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
  const statusLabel = s => ({active:'نشط',inactive:'غير نشط',vip:'VIP'})[s]||s;
  const statusBadge = s => `<span class="status-badge status-${esc(s)}">${statusLabel(s)}</span>`;
  const stageLabel = s => ({new:'جديدة',contacted:'تم التواصل',proposal:'عرض سعر',negotiation:'تفاوض',won:'ناجحة',lost:'خاسرة'})[s]||s;
  const stageBadge = s => `<span class="stage-badge stage-${esc(s)}">${stageLabel(s)}</span>`;
  const sourceLabel = s => ({website:'الموقع',social:'السوشيال ميديا',referral:'ترشيح',ads:'إعلان',other:'أخرى'})[s]||'أخرى';
  const priorityLabel = s => ({high:'عالية',medium:'متوسطة',low:'منخفضة'})[s]||s;
  const waPhone = p => { let n=String(p||'').replace(/\D/g,''); if(n.startsWith('0')) n='20'+n.slice(1); return n; };
  const typeLabel = s => ({call:'مكالمة',meeting:'اجتماع',email:'بريد إلكتروني',whatsapp:'واتساب',note:'ملاحظة'})[s]||s;
  const customerCell = c => `<div class="customer-cell"><div class="customer-avatar">${esc(initials(c.fullName))}</div><div><span class="customer-name">${esc(c.fullName)}</span><span class="customer-sub">${esc(c.company|| (c.category==='company'?'شركة':'فرد'))}</span></div></div>`;
  const actionButtons = (kind,recordId) => `<div class="action-btns"><button class="action-btn" data-action="edit-${kind}" data-id="${esc(recordId)}" title="تعديل"><i class="fa-solid fa-pen"></i></button><button class="action-btn delete" data-action="delete-${kind}" data-id="${esc(recordId)}" title="حذف"><i class="fa-solid fa-trash"></i></button></div>`;

  function navigate(next) {
    page=next; $$('.page').forEach(p=>p.classList.toggle('active',p.id===next));
    $$('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.page===next));
    const active=$(`.nav-item[data-page="${next}"] span`);
    $('#pageTitle').textContent=active?active.textContent:({dashboard:'لوحة التحكم',customers:'إدارة العملاء',leads:'الفرص البيعية',tasks:'المهام والمتابعات',activities:'سجل التواصل',reports:'التقارير',settings:'الإعدادات'}[next]||'');
    $('#sidebar').classList.remove('open'); $('#sidebarBackdrop').classList.remove('active');
    renderPage();
  }
  function renderPage() {
    if(page==='dashboard') renderDashboard();
    if(page==='customers') renderCustomers();
    if(page==='leads') renderLeads();
    if(page==='tasks') renderTasks();
    if(page==='activities') renderActivities();
    if(page==='reports') renderReports();
    updateNav();
  }
  function updateNav(){
    $('#navCustomersCount').textContent=get('customers').length;
    $('#navLeadsCount').textContent=get('leads').filter(x=>!['won','lost'].includes(x.stage)).length;
    $('#navTasksCount').textContent=get('tasks').filter(x=>x.status==='open').length;
    const overdue=get('tasks').some(t=>t.status==='open'&&t.due<today());
    $('#notificationDot').classList.toggle('show',overdue);
  }

  function renderDashboard(){
    const cs=get('customers'),ls=get('leads'),ts=get('tasks');
    const month=new Date().getMonth(),year=new Date().getFullYear();
    const newMonth=cs.filter(c=>{const d=new Date(c.createdAt);return d.getMonth()===month&&d.getFullYear()===year}).length;
    const open=ls.filter(l=>!['won','lost'].includes(l.stage));
    const pending=ts.filter(t=>t.status==='open');
    $('#totalCustomers').textContent=cs.length; $('#activeCustomers').textContent=cs.filter(c=>c.status==='active'||c.status==='vip').length;
    $('#newCustomers').textContent=newMonth; $('#pipelineValue').textContent=money(open.reduce((s,l)=>s+Number(l.value||0),0));
    $('#pendingTasks').textContent=pending.length;
    $('#recentCustomersTable').innerHTML=cs.slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5).map(c=>`<tr><td>${customerCell(c)}</td><td><span>${esc(c.email)}</span><small class="customer-sub" dir="ltr">${esc(c.phone)}</small></td><td>${c.category==='company'?'شركة':'فرد'}</td><td>${statusBadge(c.status)}</td><td>${dt(c.createdAt)}</td><td><button class="action-btn" data-action="view-customer" data-id="${c.id}"><i class="fa-solid fa-eye"></i></button></td></tr>`).join('')||`<tr><td colspan="6">${empty('لا يوجد عملاء')}</td></tr>`;
    const stages=['new','contacted','proposal','negotiation','won','lost'],max=Math.max(1,...stages.map(s=>ls.filter(l=>l.stage===s).length));
    $('#pipelineSummary').innerHTML=stages.map(s=>{const n=ls.filter(l=>l.stage===s).length;return `<div class="pipeline-row"><span>${stageLabel(s)}</span><div class="pipeline-track"><i style="width:${n/max*100}%"></i></div><strong>${n}</strong></div>`}).join('');
    const upcoming=pending.slice().sort((a,b)=>a.due.localeCompare(b.due)).slice(0,4);
    $('#upcomingTasks').innerHTML=upcoming.map(t=>`<div class="upcoming-item"><div class="date-chip">${new Date(t.due+'T00:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'short'})}</div><div><strong>${esc(t.title)}</strong><small>${esc(t.customer||'بدون عميل')} · ${t.due<today()?'متأخرة':date(t.due)}</small></div></div>`).join('')||empty('لا توجد مهام قادمة');
    renderCharts();
  }
  function renderCharts(){
    if(typeof Chart==='undefined')return;
    const dark=document.documentElement.dataset.theme==='dark',grid=dark?'#30364a':'#edf0f5',text=dark?'#aeb7ca':'#78849a';
    Chart.defaults.font.family='Cairo';Chart.defaults.color=text;
    const months=[],counts=[];for(let i=5;i>=0;i--){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);months.push(d.toLocaleDateString('ar-EG',{month:'short'}));counts.push(get('customers').filter(c=>{const x=new Date(c.createdAt);return x.getMonth()===d.getMonth()&&x.getFullYear()===d.getFullYear()}).length)}
    const c1=$('#growthChart');if(c1){charts.growth?.destroy();charts.growth=new Chart(c1,{type:'line',data:{labels:months,datasets:[{data:counts,borderColor:'#6b62df',backgroundColor:'rgba(107,98,223,.12)',fill:true,tension:.4,pointRadius:4,borderWidth:2}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false}},y:{beginAtZero:true,grid:{color:grid},ticks:{precision:0}}}}})}
    const c2=$('#categoryChart');if(c2){charts.category?.destroy();charts.category=new Chart(c2,{type:'doughnut',data:{labels:['أفراد','شركات'],datasets:[{data:[get('customers').filter(c=>c.category==='individual').length,get('customers').filter(c=>c.category==='company').length],backgroundColor:['#6b62df','#20b486'],borderWidth:0,spacing:4}]},options:{responsive:true,maintainAspectRatio:false,cutout:'68%',plugins:{legend:{display:false}}}})}
  }

  function renderCustomers(){
    let list=get('customers');
    const search=($('#searchCustomers')?.value||'').trim().toLowerCase(),status=$('#filterStatus')?.value||'',category=$('#filterCategory')?.value||'',sort=$('#customerSort')?.value||'newest';
    if(search)list=list.filter(c=>[c.fullName,c.email,c.phone,c.company,c.city].join(' ').toLowerCase().includes(search));
    if(status)list=list.filter(c=>c.status===status);if(category)list=list.filter(c=>c.category===category);
    list.sort((a,b)=>sort==='oldest'?new Date(a.createdAt)-new Date(b.createdAt):sort==='name'?a.fullName.localeCompare(b.fullName,'ar'):sort==='balance'?Number(b.balance)-Number(a.balance):new Date(b.createdAt)-new Date(a.createdAt));
    const total=list.length,pages=Math.max(1,Math.ceil(total/customerFilters.perPage));customerFilters.page=Math.min(customerFilters.page,pages);
    const items=list.slice((customerFilters.page-1)*customerFilters.perPage,customerFilters.page*customerFilters.perPage);
    $('#customersTable').innerHTML=items.map(c=>`<tr><td><input type="checkbox" class="row-checkbox" value="${c.id}"></td><td>${customerCell(c)}</td><td>${esc(c.email)}</td><td dir="ltr">${esc(c.phone)}</td><td>${c.category==='company'?'🏢 شركة':'👤 فرد'}</td><td>${statusBadge(c.status)}</td><td><strong>${money(c.balance)}</strong></td><td>${actionButtons('customer',c.id)} <button class="action-btn" data-action="view-customer" data-id="${c.id}" title="عرض"><i class="fa-solid fa-eye"></i></button></td></tr>`).join('')||`<tr><td colspan="8">${empty('لا يوجد عملاء مطابقون','جرّب تغيير كلمات البحث أو الفلاتر.')}</td></tr>`;
    $('#tableInfo').textContent=`${total} عميل في قاعدة البيانات`;$('#customerCount').textContent=total;$('#customerTableInfo').textContent=`عرض ${items.length} من ${total} عميل`;
    $('#pagination').innerHTML=Array.from({length:pages},(_,i)=>`<button data-page="${i+1}" class="${customerFilters.page===i+1?'active':''}">${i+1}</button>`).join('');
  }
  function renderLeads(){
    let list=get('leads'),search=($('#searchLeads')?.value||'').toLowerCase(),stage=$('#leadStageFilter')?.value||'',source=$('#leadSourceFilter')?.value||'';
    if(search)list=list.filter(l=>[l.title,l.customerName,l.email].join(' ').toLowerCase().includes(search));if(stage)list=list.filter(l=>l.stage===stage);if(source)list=list.filter(l=>l.source===source);
    const all=get('leads'),open=all.filter(l=>!['won','lost'].includes(l.stage));
    $('#leadStats').innerHTML=`<div class="strip-item"><span>إجمالي الفرص</span><strong>${all.length}</strong></div><div class="strip-item"><span>فرص مفتوحة</span><strong>${open.length}</strong></div><div class="strip-item"><span>قيمة الفرص المفتوحة</span><strong>${money(open.reduce((s,l)=>s+Number(l.value||0),0))}</strong></div><div class="strip-item"><span>صفقات ناجحة</span><strong>${all.filter(l=>l.stage==='won').length}</strong></div>`;
    $('#leadsTable').innerHTML=list.map(l=>`<tr><td><strong>${esc(l.title)}</strong><small class="customer-sub">${esc(l.notes||'')}</small></td><td>${esc(l.customerName)}<small class="customer-sub">${esc(l.email||l.phone||'')}</small></td><td>${sourceLabel(l.source)}</td><td>${stageBadge(l.stage)}</td><td><strong>${money(l.value)}</strong></td><td>${date(l.closeDate)}</td><td>${actionButtons('lead',l.id)}</td></tr>`).join('')||`<tr><td colspan="7">${empty('لا توجد فرص مطابقة')}</td></tr>`;
    $('#leadsInfo').textContent=`عرض ${list.length} فرصة`;
  }
  function renderTasks(){
    let list=get('tasks'),search=($('#searchTasks')?.value||'').toLowerCase(),status=$('#taskStatusFilter')?.value||'',priority=$('#taskPriorityFilter')?.value||'';
    if(search)list=list.filter(t=>[t.title,t.customer,t.notes].join(' ').toLowerCase().includes(search));if(status)list=list.filter(t=>t.status===status);if(priority)list=list.filter(t=>t.priority===priority);
    list.sort((a,b)=>a.due.localeCompare(b.due));
    const all=get('tasks'),open=all.filter(t=>t.status==='open'),done=all.filter(t=>t.status==='done'),overdue=open.filter(t=>t.due<today());
    $('#taskSummary').innerHTML=`<div class="strip-item"><span>كل المهام</span><strong>${all.length}</strong></div><div class="strip-item"><span>مفتوحة</span><strong>${open.length}</strong></div><div class="strip-item"><span>متأخرة</span><strong style="color:var(--red)">${overdue.length}</strong></div>`;
    $('#tasksList').innerHTML=list.map(t=>`<div class="task-item ${t.status==='done'?'task-done':''}"><input class="task-check" type="checkbox" data-task-check="${t.id}" ${t.status==='done'?'checked':''}><div class="task-main"><strong>${esc(t.title)}</strong><small>${esc(t.customer||'بدون عميل')} ${t.notes?' · '+esc(t.notes):''}</small></div><div class="task-meta"><span class="priority-badge priority-${t.priority}">${priorityLabel(t.priority)}</span><span class="task-due ${t.status==='open'&&t.due<today()?'overdue':''}">${t.due<today()&&t.status==='open'?'متأخرة · ':''}${date(t.due)}</span>${actionButtons('task',t.id)}</div></div>`).join('')||empty('لا توجد مهام','أضف مهمة جديدة أو غيّر الفلاتر.');
    const pct=all.length?Math.round(done.length/all.length*100):0;
    $('#taskBreakdown').innerHTML=[['مكتملة',done.length,'#20b486'],['مفتوحة',open.length,'#6b62df'],['متأخرة',overdue.length,'#e35b68']].map(([label,n,color])=>`<div class="task-break-row"><div><span>${label}</span><strong>${n}</strong></div><div class="pipeline-track"><i style="width:${all.length?n/all.length*100:0}%;background:${color}"></i></div></div>`).join('')+`<p class="muted" style="font-size:9px">نسبة الإنجاز: ${pct}%</p>`;
  }
  function renderActivities(){
    let list=get('activities'),search=($('#searchActivities')?.value||'').toLowerCase(),type=$('#activityTypeFilter')?.value||'';
    if(search)list=list.filter(a=>[a.customer,a.title,a.details].join(' ').toLowerCase().includes(search));if(type)list=list.filter(a=>a.type===type);
    list.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
    const icons={call:'phone',meeting:'users',email:'envelope',whatsapp:'whatsapp',note:'note-sticky'};
    $('#activityCount').textContent=`${list.length} نشاط`;
    $('#activitiesTimeline').innerHTML=list.map(a=>`<div class="timeline-item"><strong>${esc(a.title)}</strong><p>${esc(a.details||'بدون تفاصيل')}</p><div class="timeline-meta"><span class="timeline-icon"><i class="fa-solid fa-${icons[a.type]||'circle'}"></i> ${typeLabel(a.type)}</span><span>${esc(a.customer||'بدون عميل')}</span><span>${new Date(a.createdAt).toLocaleString('ar-EG')}</span></div></div>`).join('')||empty('لا يوجد سجل تواصل','سجّل أول مكالمة أو اجتماع مع أحد العملاء.');
  }
  function renderReports(){
    const ls=get('leads'),ts=get('tasks'),acts=get('activities'),won=ls.filter(l=>l.stage==='won').length;
    $('#conversionRate').textContent=(ls.length?Math.round(won/ls.length*100):0)+'%';
    $('#avgLeadValue').textContent=money(ls.length?ls.reduce((s,l)=>s+Number(l.value||0),0)/ls.length:0);
    $('#totalActivities').textContent=acts.length;$('#completedTasks').textContent=ts.filter(t=>t.status==='done').length;
    if(typeof Chart==='undefined')return;
    const dark=document.documentElement.dataset.theme==='dark',grid=dark?'#30364a':'#edf0f5',text=dark?'#aeb7ca':'#78849a';Chart.defaults.color=text;Chart.defaults.font.family='Cairo';
    const stages=['new','contacted','proposal','negotiation','won','lost'],values=stages.map(s=>ls.filter(l=>l.stage===s).reduce((a,l)=>a+Number(l.value||0),0));
    if($('#leadValueChart')){charts.lead?.destroy();charts.lead=new Chart($('#leadValueChart'),{type:'bar',data:{labels:stages.map(stageLabel),datasets:[{data:values,backgroundColor:['#9aa4ed','#6c9ee6','#9b7bdb','#e6a45e','#24b486','#e47780'],borderRadius:7}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false}},y:{beginAtZero:true,grid:{color:grid}}}}})}
    const sources=['website','social','referral','ads','other'];
    if($('#leadSourceChart')){charts.source?.destroy();charts.source=new Chart($('#leadSourceChart'),{type:'doughnut',data:{labels:sources.map(sourceLabel),datasets:[{data:sources.map(s=>ls.filter(l=>l.source===s).length),backgroundColor:['#6b62df','#20b486','#e99a3b','#3988d8','#e47780'],borderWidth:0,spacing:3}]},options:{responsive:true,maintainAspectRatio:false,cutout:'65%'}})}
  }

  function openModal(title,eyebrow,body,onSubmit){
    $('#modalTitle').textContent=title;$('#modalEyebrow').textContent=eyebrow;$('#modalBody').innerHTML=body;$('#modalOverlay').classList.add('active');
    const form=$('#recordForm');if(form)form.addEventListener('submit',e=>{e.preventDefault();onSubmit(new FormData(form));});
  }
  function closeModal(){$('#modalOverlay').classList.remove('active');$('#modalBody').innerHTML='';}
  const field=(label,name,value='',type='text',opts={})=>`<div class="form-field ${opts.full?'full':''}"><label>${label}${opts.required?' <span class="required">*</span>':''}</label>${opts.options?`<select name="${name}" ${opts.required?'required':''}>${opts.options.map(o=>`<option value="${o[0]}" ${o[0]===value?'selected':''}>${o[1]}</option>`).join('')}</select>`:type==='textarea'?`<textarea name="${name}" placeholder="${opts.placeholder||''}">${esc(value)}</textarea>`:`<input type="${type}" name="${name}" value="${esc(value)}" placeholder="${opts.placeholder||''}" ${opts.required?'required':''} ${opts.min?'min="'+opts.min+'"':''}>`}</div>`;
  const formShell=(fields,button='حفظ البيانات')=>`<form id="recordForm"><div class="form-grid">${fields}</div><div class="form-actions"><button class="btn btn-primary" type="submit"><i class="fa-solid fa-check"></i> ${button}</button><button class="btn btn-light" type="button" id="cancelModal">إلغاء</button></div></form>`;
  function customerModal(record=null){
    const c=record||{};
    openModal(record?'تعديل بيانات العميل':'إضافة عميل جديد','CUSTOMER PROFILE',formShell(
      field('اسم العميل','fullName',c.fullName,'text',{required:true})+field('البريد الإلكتروني','email',c.email,'email',{required:true})+
      field('رقم الهاتف','phone',c.phone,'tel',{required:true})+field('نوع الحساب','category',c.category||'individual','', {options:[['individual','فرد'],['company','شركة']]})+
      field('اسم الشركة','company',c.company)+field('الحالة','status',c.status||'active','',{options:[['active','نشط'],['vip','VIP'],['inactive','غير نشط']]})+
      field('القيمة التقديرية بالجنيه','balance',c.balance||0,'number',{min:'0'})+field('المدينة','city',c.city)+
      field('الدولة','country',c.country||'مصر')+field('العنوان','address',c.address)+field('ملاحظات','notes',c.notes,'textarea',{full:true})
    ),fd=>{
      const d=Object.fromEntries(fd.entries());d.balance=Number(d.balance)||0;
      if(!d.fullName.trim()||!d.phone.trim()||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)){toast('تأكد من الاسم والهاتف وصحة البريد الإلكتروني','error');return;}
      const all=get('customers');if(record){save('customers',all.map(x=>x.id===record.id?{...x,...d,updatedAt:new Date().toISOString()}:x));toast('تم تحديث بيانات العميل');}else{all.unshift({...d,id:id('cus'),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});save('customers',all);toast('تم إضافة العميل بنجاح');}
      closeModal();renderPage();
    });
    $('#cancelModal').onclick=closeModal;
  }
  function leadModal(record=null){
    const l=record||{};
    openModal(record?'تعديل الفرصة البيعية':'إضافة فرصة بيعية','SALES OPPORTUNITY',formShell(
      field('اسم الفرصة','title',l.title,'text',{required:true})+field('اسم العميل / جهة الاتصال','customerName',l.customerName,'text',{required:true})+
      field('البريد الإلكتروني','email',l.email,'email')+field('رقم الهاتف','phone',l.phone,'tel')+
      field('مصدر الفرصة','source',l.source||'website','',{options:[['website','الموقع'],['social','السوشيال ميديا'],['referral','ترشيح'],['ads','إعلان'],['other','أخرى']]})+
      field('مرحلة البيع','stage',l.stage||'new','',{options:[['new','جديدة'],['contacted','تم التواصل'],['proposal','عرض سعر'],['negotiation','تفاوض'],['won','ناجحة'],['lost','خاسرة']]})+
      field('القيمة المتوقعة (EGP)','value',l.value||0,'number',{min:'0'})+field('تاريخ الإغلاق المتوقع','closeDate',l.closeDate||today(),'date')+
      field('ملاحظات','notes',l.notes,'textarea',{full:true})
    ),fd=>{
      const d=Object.fromEntries(fd.entries());d.value=Number(d.value)||0;
      if(!d.title.trim()||!d.customerName.trim()){toast('اسم الفرصة واسم العميل مطلوبان','error');return;}
      const all=get('leads');if(record){save('leads',all.map(x=>x.id===record.id?{...x,...d,updatedAt:new Date().toISOString()}:x));toast('تم تحديث الفرصة');}else{all.unshift({...d,id:id('lead'),createdAt:new Date().toISOString()});save('leads',all);toast('تمت إضافة الفرصة');}
      closeModal();renderPage();
    });$('#cancelModal').onclick=closeModal;
  }
  function taskModal(record=null){
    const t=record||{};
    openModal(record?'تعديل المهمة':'إضافة مهمة جديدة','TASK & FOLLOW-UP',formShell(
      field('عنوان المهمة','title',t.title,'text',{required:true})+field('العميل المرتبط','customer',t.customer||'','text')+
      field('تاريخ الاستحقاق','due',t.due||today(),'date',{required:true})+field('الأولوية','priority',t.priority||'medium','',{options:[['high','عالية'],['medium','متوسطة'],['low','منخفضة']]})+
      field('الحالة','status',t.status||'open','',{options:[['open','مفتوحة'],['done','مكتملة']]})+field('ملاحظات','notes',t.notes,'textarea',{full:true})
    ),fd=>{
      const d=Object.fromEntries(fd.entries());if(!d.title.trim()||!d.due){toast('عنوان المهمة وتاريخ الاستحقاق مطلوبان','error');return;}
      const all=get('tasks');if(record)save('tasks',all.map(x=>x.id===record.id?{...x,...d}:x));else{all.push({...d,id:id('task'),createdAt:new Date().toISOString()});}
      closeModal();toast(record?'تم تحديث المهمة':'تمت إضافة المهمة');renderPage();
    });$('#cancelModal').onclick=closeModal;
  }
  function activityModal(){
    const customers=get('customers').map(c=>[c.fullName,c.fullName]);customers.unshift(['','بدون عميل محدد']);
    openModal('تسجيل تواصل جديد','CUSTOMER ACTIVITY',formShell(
      field('العميل','customer','','',{options:customers})+field('نوع التواصل','type','call','',{options:[['call','مكالمة'],['meeting','اجتماع'],['email','بريد إلكتروني'],['whatsapp','واتساب'],['note','ملاحظة']]})+
      field('عنوان النشاط','title','','text',{required:true})+field('تاريخ التواصل','createdAt',new Date().toISOString().slice(0,16),'datetime-local')+
      field('تفاصيل التواصل','details','','textarea',{full:true})
    ),fd=>{
      const d=Object.fromEntries(fd.entries());if(!d.title.trim()){toast('عنوان النشاط مطلوب','error');return;}
      const all=get('activities');all.unshift({...d,id:id('act'),createdAt:d.createdAt?new Date(d.createdAt).toISOString():new Date().toISOString()});save('activities',all);
      closeModal();toast('تم تسجيل النشاط');renderPage();
    });$('#cancelModal').onclick=closeModal;
  }

  async function removeRecord(kind,recordId){
    if(!confirm('هل أنت متأكد من حذف هذا السجل؟'))return;
    const key={customer:'customers',lead:'leads',task:'tasks'}[kind];save(key,get(key).filter(x=>x.id!==recordId));toast('تم حذف السجل');renderPage();
  }
  function viewCustomer(recordId){
    const c=get('customers').find(x=>x.id===recordId);if(!c)return;
    openModal('تفاصيل العميل','CUSTOMER DETAILS',`<div class="form-grid">
      <div class="form-field"><label>الاسم</label><strong>${esc(c.fullName)}</strong></div><div class="form-field"><label>الحالة</label>${statusBadge(c.status)}</div>
      <div class="form-field"><label>البريد الإلكتروني</label><span>${esc(c.email)}</span></div><div class="form-field"><label>الهاتف</label><span dir="ltr">${esc(c.phone)}</span></div>
      <div class="form-field"><label>نوع الحساب</label><span>${c.category==='company'?'شركة':'فرد'}</span></div><div class="form-field"><label>القيمة التقديرية</label><strong>${money(c.balance)}</strong></div>
      <div class="form-field"><label>المدينة</label><span>${esc(c.city||'—')}</span></div><div class="form-field"><label>تاريخ الإضافة</label><span>${dt(c.createdAt)}</span></div>
      <div class="form-field full"><label>ملاحظات</label><span>${esc(c.notes||'لا توجد ملاحظات')}</span></div>
      <div class="form-field full"><label>إجراءات سريعة</label><div class="heading-actions"><a class="btn btn-light" href="tel:${encodeURIComponent(c.phone)}"><i class="fa-solid fa-phone"></i> اتصال</a><a class="btn btn-light" target="_blank" rel="noopener" href="https://wa.me/${waPhone(c.phone)}"><i class="fa-brands fa-whatsapp"></i> واتساب</a><a class="btn btn-light" href="mailto:${encodeURIComponent(c.email)}"><i class="fa-solid fa-envelope"></i> بريد</a></div></div>
    </div><div class="form-actions"><button class="btn btn-primary" id="editFromView">تعديل بيانات العميل</button><button class="btn btn-light" id="cancelModal">إغلاق</button></div>`);
    $('#cancelModal').onclick=closeModal;$('#editFromView').onclick=()=>{closeModal();customerModal(c);};
  }

  function exportBackup(){
    const backup={app:'NEXUS CRM',version:'2.0.0',exportedAt:new Date().toISOString(),customers:get('customers'),leads:get('leads'),tasks:get('tasks'),activities:get('activities'),settings:JSON.parse(localStorage.getItem(KEYS.settings)||'{}')};
    download(JSON.stringify(backup,null,2),`nexus-crm-backup-${today()}.json`,'application/json');toast('تم تنزيل النسخة الاحتياطية');
  }
  function download(content,filename,type){
    const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);
  }
  function exportCSV(){
    const rows=[['الاسم','البريد','الهاتف','النوع','الحالة','القيمة','المدينة'],...get('customers').map(c=>[c.fullName,c.email,c.phone,c.category,statusLabel(c.status),c.balance,c.city])];
    const csv='\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
    download(csv,`nexus-customers-${today()}.csv`,'text/csv;charset=utf-8');toast('تم تصدير ملف CSV');
  }
  function importBackup(file){
    const reader=new FileReader();reader.onload=()=>{
      try{const d=JSON.parse(reader.result);if(!d||!Array.isArray(d.customers))throw new Error('invalid');
        ['customers','leads','tasks','activities'].forEach(k=>{if(Array.isArray(d[k]))save(k,d[k]);});
        if(d.settings)write(KEYS.settings,d.settings);toast('تم استيراد النسخة الاحتياطية بنجاح');applyTheme();navigate('dashboard');
      }catch{toast('ملف النسخة الاحتياطية غير صالح','error');}
    };reader.readAsText(file);
  }
  function applyTheme(){
    const theme=JSON.parse(localStorage.getItem(KEYS.settings)||'{"theme":"light"}').theme||'light';
    document.documentElement.dataset.theme=theme;$('#darkModeSwitch').checked=theme==='dark';
    $('#themeToggle').innerHTML=theme==='dark'?'<i class="fa-regular fa-sun"></i>':'<i class="fa-regular fa-moon"></i>';
    Object.values(charts).forEach(c=>c?.destroy());charts={};
  }

  function bind(){
    $$('[data-page]').forEach(el=>el.addEventListener('click',()=>navigate(el.dataset.page)));
    $$('[data-goto]').forEach(el=>el.addEventListener('click',()=>navigate(el.dataset.goto)));
    $('#menuToggle').onclick=()=>{$('#sidebar').classList.add('open');$('#sidebarBackdrop').classList.add('active')};
    $('#sidebarClose').onclick=$('#sidebarBackdrop').onclick=()=>{$('#sidebar').classList.remove('open');$('#sidebarBackdrop').classList.remove('active')};
    $('#themeToggle').onclick=()=>{const s=JSON.parse(localStorage.getItem(KEYS.settings)||'{}');s.theme=s.theme==='dark'?'light':'dark';write(KEYS.settings,s);applyTheme();renderPage()};
    $('#darkModeSwitch').onchange=e=>{write(KEYS.settings,{theme:e.target.checked?'dark':'light'});applyTheme();renderPage()};
    $('#quickAddBtn').onclick=$('#addCustomerBtn').onclick=()=>customerModal();
    $('#addLeadBtn').onclick=()=>leadModal();$('#addTaskBtn').onclick=()=>taskModal();$('#addActivityBtn').onclick=activityModal;
    $('#searchCustomers').oninput=()=>{customerFilters.page=1;renderCustomers()};
    $('#filterStatus').onchange=$('#filterCategory').onchange=$('#customerSort').onchange=renderCustomers;
    $('#clearFilters').onclick=()=>{$('#searchCustomers').value='';$('#filterStatus').value='';$('#filterCategory').value='';$('#customerSort').value='newest';customerFilters.page=1;renderCustomers()};
    $('#pagination').onclick=e=>{const b=e.target.closest('[data-page]');if(b){customerFilters.page=Number(b.dataset.page);renderCustomers()}};
    ['searchLeads','leadStageFilter','leadSourceFilter'].forEach(id=>$('#'+id).addEventListener('input',renderLeads));
    ['searchTasks','taskStatusFilter','taskPriorityFilter'].forEach(id=>$('#'+id).addEventListener('input',renderTasks));
    ['searchActivities','activityTypeFilter'].forEach(id=>$('#'+id).addEventListener('input',renderActivities));
    document.addEventListener('click',e=>{
      const b=e.target.closest('[data-action]');if(!b)return;const {action,id:rid}=b.dataset;
      if(action==='view-customer')viewCustomer(rid);
      if(action==='edit-customer')customerModal(get('customers').find(x=>x.id===rid));
      if(action==='delete-customer')removeRecord('customer',rid);
      if(action==='edit-lead')leadModal(get('leads').find(x=>x.id===rid));
      if(action==='delete-lead')removeRecord('lead',rid);
      if(action==='edit-task')taskModal(get('tasks').find(x=>x.id===rid));
      if(action==='delete-task')removeRecord('task',rid);
    });
    $('#tasksList').addEventListener('change',e=>{const cb=e.target.closest('[data-task-check]');if(!cb)return;save('tasks',get('tasks').map(t=>t.id===cb.dataset.taskCheck?{...t,status:cb.checked?'done':'open'}:t));renderTasks();updateNav();});
    $('#selectAllCustomers').onchange=e=>$$('.row-checkbox').forEach(c=>c.checked=e.target.checked);
    $('#exportCustomersBtn').onclick=exportCSV;$('#exportReportBtn').onclick=exportBackup;$('#exportQuickBtn').onclick=exportBackup;$('#exportDataBtn').onclick=exportBackup;
    $('#importDataBtn').onclick=()=>$('#importFile').click();$('#importFile').onchange=e=>{if(e.target.files[0])importBackup(e.target.files[0]);e.target.value=''};
    $('#clearAllBtn').onclick=()=>{if(confirm('سيتم حذف كل بيانات النظام نهائيًا. هل تريد المتابعة؟')){Object.values(KEYS).forEach(k=>localStorage.removeItem(k));seed();applyTheme();toast('تمت إعادة ضبط بيانات النظام');navigate('dashboard')}};
    $('#modalClose').onclick=closeModal;$('#modalOverlay').onclick=e=>{if(e.target.id==='modalOverlay')closeModal()};
    $('#notificationBtn').onclick=()=>navigate('tasks');
    $('#globalSearch').oninput=e=>{const v=e.target.value.trim();if(v.length>1){navigate('customers');$('#searchCustomers').value=v;renderCustomers()}};
    document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#globalSearch').focus()}if(e.key==='Escape')closeModal()});
  }
  function init(){
    seed();applyTheme();
    $('#currentDate').textContent=new Date().toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    bind();renderDashboard();updateNav();
    console.info('NEXUS CRM 2.0 initialized');
  }
  document.addEventListener('DOMContentLoaded',init);
})();