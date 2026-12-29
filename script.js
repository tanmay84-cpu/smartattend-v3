/* Smart Attendance System V3.0
   Data is stored in this browser using localStorage. Export backups regularly. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const today = () => new Date().toLocaleDateString("en-CA");
  const monthNow = () => today().slice(0,7);
  const load = (key, fallback) => { try { const v=JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } };
  let students = load("smartAttendanceStudents", []);
  let records = load("smartAttendanceRecords", {});
  let chart = null, selectedCalendarDate = "";
  const statusNames = {present:"Present", absent:"Absent", leave:"Leave"};
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const save = () => { localStorage.setItem("smartAttendanceStudents",JSON.stringify(students)); localStorage.setItem("smartAttendanceRecords",JSON.stringify(records)); };
  const toast = msg => { const el=$("toast"); el.textContent=msg; el.classList.add("show"); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),2600); };
  const dateLabel = d => new Date(d+"T00:00:00").toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
  const getDay = d => records[d] || {};
  const countDay = d => { const r=getDay(d); return {present:Object.values(r).filter(x=>x==="present").length,absent:Object.values(r).filter(x=>x==="absent").length,leave:Object.values(r).filter(x=>x==="leave").length,marked:Object.keys(r).length}; };
  const showView = name => {
    document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));
    $(name+"View").classList.add("active");
    document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
    $("pageTitle").textContent=({dashboard:"Dashboard",students:"Students",attendance:"Take Attendance",calendar:"Attendance Calendar",reports:"Reports & Analytics",backup:"Backup & Settings"})[name];
    $("sidebar").classList.remove("open");
    if(name==="dashboard") renderDashboard(); if(name==="students") renderStudents(); if(name==="attendance") renderAttendance(); if(name==="calendar") renderCalendar(); if(name==="reports") renderReports();
  };
  document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
  document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
  $("menuBtn").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
  $("todayLabel").textContent=dateLabel(today()); $("chartDate").textContent=dateLabel(today());
  $("attendanceDate").value=today(); $("calendarMonth").value=monthNow(); $("reportFrom").value=monthNow()+"-01"; $("reportTo").value=today();

  function renderDashboard(){
    const c=countDay(today()), total=students.length, rate=c.marked?Math.round(c.present/c.marked*100):0;
    $("totalStudents").textContent=total; $("presentToday").textContent=c.present; $("absentToday").textContent=c.absent; $("rateToday").textContent=rate+"%"; $("presentSub").textContent=c.marked+" of "+total+" marked";
    $("chartEmpty").style.display=c.marked?"none":"grid";
    if(chart) chart.destroy();
    if(window.Chart){ chart=new Chart($("overviewChart"),{type:"doughnut",data:{labels:["Present","Absent","Leave"],datasets:[{data:[c.present,c.absent,c.leave],backgroundColor:["#16a36f","#e05a61","#e8ad3c"],borderWidth:0,hoverOffset:4}]},options:{responsive:true,maintainAspectRatio:false,cutout:"68%",plugins:{legend:{position:"bottom",labels:{usePointStyle:true,boxWidth:7,font:{size:10}}}}}}); }
    const dates=Object.keys(records).sort().reverse().slice(0,5);
    $("recentRows").innerHTML=dates.length?dates.map(d=>{const x=countDay(d);return `<tr><td>${dateLabel(d)}</td><td>${x.present}</td><td>${x.absent}</td><td>${x.leave}</td><td>${Math.max(0,students.length-x.marked)}</td></tr>`}).join(""):'<tr><td colspan="5" class="empty">No attendance saved yet.</td></tr>';
  }
  function renderStudents(){
    const q=$("studentSearch").value.trim().toLowerCase();
    const list=[...students].sort((a,b)=>a.roll-b.roll).filter(s=>String(s.roll).includes(q)||s.name.toLowerCase().includes(q));
    $("studentCount").textContent=students.length;
    $("studentsRows").innerHTML=list.length?list.map(s=>`<tr><td>${s.roll}</td><td><b>${esc(s.name)}</b></td><td>${esc(s.parent||"—")}</td><td>${esc(s.contact||"—")}</td><td><button class="action-btn" data-edit="${s.id}">Edit</button><button class="action-btn delete" data-delete="${s.id}">Delete</button></td></tr>`).join(""):'<tr><td colspan="5" class="empty">No matching students found.</td></tr>';
    $("studentsRows").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editStudent(b.dataset.edit));
    $("studentsRows").querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteStudent(b.dataset.delete));
  }
  function openStudentForm(s=null){
    $("studentFormPanel").classList.remove("hidden"); $("studentFormTitle").textContent=s?"Edit student":"Add new student";
    $("editStudentId").value=s?.id||""; $("rollInput").value=s?.roll??(students.length?Math.max(...students.map(x=>x.roll))+1:1);
    $("nameInput").value=s?.name||""; $("parentInput").value=s?.parent||""; $("contactInput").value=s?.contact||"";
    $("nameInput").focus();
  }
  function closeStudentForm(){ $("studentFormPanel").classList.add("hidden"); $("studentForm").reset(); $("editStudentId").value=""; }
  $("showStudentForm").onclick=()=>openStudentForm(); $("closeStudentForm").onclick=closeStudentForm; $("cancelStudent").onclick=closeStudentForm;
  $("studentForm").onsubmit=e=>{
    e.preventDefault(); const id=$("editStudentId").value, roll=Number($("rollInput").value), name=$("nameInput").value.trim();
    if(!Number.isInteger(roll)||roll<1||!name)return toast("Enter a valid roll number and student name.");
    if(students.some(s=>s.roll===roll&&s.id!==id))return toast("That roll number already exists.");
    if(students.some(s=>s.name.toLowerCase()===name.toLowerCase()&&s.id!==id))return toast("A student with this name already exists.");
    const item={id:id||crypto.randomUUID(),roll,name,parent:$("parentInput").value.trim(),contact:$("contactInput").value.trim()};
    if(id) students=students.map(s=>s.id===id?item:s); else students.push(item);
    students.sort((a,b)=>a.roll-b.roll); save(); closeStudentForm(); renderStudents(); renderDashboard(); toast(id?"Student updated.":"Student added.");
  };
  function editStudent(id){const s=students.find(x=>x.id===id);if(s)openStudentForm(s);}
  function deleteStudent(id){const s=students.find(x=>x.id===id);if(!s||!confirm(`Delete ${s.name}? Their saved attendance history will also be removed.`))return;students=students.filter(x=>x.id!==id);Object.keys(records).forEach(d=>delete records[d][id]);save();renderStudents();renderDashboard();toast("Student deleted.");}
  $("studentSearch").addEventListener("input",renderStudents);

  function renderAttendance(){
    const d=$("attendanceDate").value||today(), r=getDay(d);
    $("attendanceRows").innerHTML=students.length?[...students].sort((a,b)=>a.roll-b.roll).map(s=>`<tr><td>${s.roll}</td><td><b>${esc(s.name)}</b></td><td colspan="3"><select class="status-select" data-student="${s.id}"><option value="">Not marked</option><option value="present">Present</option><option value="absent">Absent</option><option value="leave">Leave</option></select></td></tr>`).join(""):'<tr><td colspan="5" class="empty">Add students before taking attendance.</td></tr>';
    $("attendanceRows").querySelectorAll("select").forEach(sel=>{sel.value=r[sel.dataset.student]||"";sel.onchange=updateMarkCounts;});
    $("attendanceHint").textContent=`${dateLabel(d)} · ${students.length} students in class`; updateMarkCounts();
  }
  function currentMarks(){const o={};$("attendanceRows").querySelectorAll("select").forEach(s=>{if(s.value)o[s.dataset.student]=s.value;});return o;}
  function updateMarkCounts(){const vals=[...$("attendanceRows").querySelectorAll("select")].map(x=>x.value);["present","absent","leave"].forEach(k=>$("mark"+k[0].toUpperCase()+k.slice(1)).textContent=vals.filter(v=>v===k).length);$("markUnmarked").textContent=vals.filter(v=>!v).length;}
  $("attendanceDate").onchange=renderAttendance;
  $("allPresent").onclick=()=>setAll("present"); $("allAbsent").onclick=()=>setAll("absent");
  function setAll(v){$("attendanceRows").querySelectorAll("select").forEach(s=>s.value=v);updateMarkCounts();}
  $("saveAttendance").onclick=()=>{
    const d=$("attendanceDate").value;if(!d)return toast("Choose a date first.");
    const marks=currentMarks(); if(Object.keys(marks).length===0)return toast("Mark at least one student.");
    records[d]=marks;save();$("saveMessage").textContent="Saved successfully at "+new Date().toLocaleTimeString();renderDashboard();toast("Attendance saved for "+dateLabel(d)+".");
  };

  function renderCalendar(){
    const value=$("calendarMonth").value||monthNow(),[y,m]=value.split("-").map(Number),first=new Date(y,m-1,1),days=new Date(y,m,0).getDate(),offset=(first.getDay()+6)%7;
    let html=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(x=>`<div class="calendar-day">${x}</div>`).join("");
    for(let i=0;i<offset;i++)html+='<div></div>';
    for(let day=1;day<=days;day++){const d=`${y}-${String(m).padStart(2,"0")}-${String(day).padStart(2,"0")}`,c=countDay(d),has=c.marked>0;html+=`<button class="calendar-date ${has?"has-record":""} ${selectedCalendarDate===d?"selected":""}" data-date="${d}">${day}${has?`<small>${c.present}/${c.marked} present</small>`:""}</button>`;}
    $("calendarGrid").innerHTML=html;
    $("calendarGrid").querySelectorAll("[data-date]").forEach(b=>b.onclick=()=>{selectedCalendarDate=b.dataset.date;const c=countDay(selectedCalendarDate);$("calendarDetail").textContent=c.marked?`${dateLabel(selectedCalendarDate)}: ${c.present} present, ${c.absent} absent, ${c.leave} on leave, ${Math.max(0,students.length-c.marked)} not marked.`:`${dateLabel(selectedCalendarDate)}: No attendance record.`;renderCalendar();});
  }
  $("calendarMonth").onchange=renderCalendar;

  function reportData(){
    const from=$("reportFrom").value||"0000-00-00",to=$("reportTo").value||"9999-99-99",sid=$("reportStudent").value;
    const dates=Object.keys(records).filter(d=>d>=from&&d<=to).sort();
    const selected=students.filter(s=>sid==="all"||s.id===sid);
    return {dates,rows:selected.map(s=>{let p=0,a=0,l=0;dates.forEach(d=>{const v=records[d]?.[s.id];if(v==="present")p++;if(v==="absent")a++;if(v==="leave")l++;});const denominator=p+a;return {...s,p,a,l,rate:denominator?Math.round(p/denominator*100):0};})};
  }
  function renderReports(){
    const old=$("reportStudent").value;
    $("reportStudent").innerHTML='<option value="all">All students</option>'+[...students].sort((a,b)=>a.roll-b.roll).map(s=>`<option value="${s.id}">${s.roll} - ${esc(s.name)}</option>`).join("");
    if([...$("reportStudent").options].some(o=>o.value===old))$("reportStudent").value=old;
    const {dates,rows}=reportData(),p=rows.reduce((n,s)=>n+s.p,0),a=rows.reduce((n,s)=>n+s.a,0),l=rows.reduce((n,s)=>n+s.l,0),den=p+a;
    $("reportSessions").textContent=dates.length;$("reportPresent").textContent=p;$("reportAbsent").textContent=a;$("reportRate").textContent=(den?Math.round(p/den*100):0)+"%";
    $("reportRows").innerHTML=rows.length?rows.map(s=>`<tr><td>${s.roll}</td><td>${esc(s.name)}</td><td>${s.p}</td><td>${s.a}</td><td>${s.l}</td><td><b>${s.rate}%</b></td></tr>`).join(""):'<tr><td colspan="6" class="empty">No students to report.</td></tr>';
  }
  $("applyReport").onclick=renderReports; $("reportStudent").onchange=renderReports;
  function exportRows(){
    const {rows}=reportData();return rows.map(s=>({"Roll number":s.roll,"Student name":s.name,"Present":s.p,"Absent":s.a,"Leave":s.l,"Attendance %":s.rate}));
  }
  function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  $("exportCsv").onclick=()=>{const rows=exportRows();if(!rows.length)return toast("No report data to export.");const headers=Object.keys(rows[0]);const csv=[headers.join(","),...rows.map(r=>headers.map(h=>`"${String(r[h]).replace(/"/g,'""')}"`).join(","))].join("\n");downloadBlob(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),"attendance-report.csv");};
  $("exportExcel").onclick=()=>{const rows=exportRows();if(!rows.length)return toast("No report data to export.");if(!window.XLSX)return toast("Excel library needs internet. Use CSV instead.");const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),"Attendance");XLSX.writeFile(wb,"attendance-report.xlsx");};
  $("exportPdf").onclick=()=>{const rows=exportRows();if(!rows.length)return toast("No report data to export.");if(!window.jspdf)return toast("PDF library needs internet. Use CSV instead.");const doc=new jspdf.jsPDF();doc.setFontSize(16);doc.text("Smart Attendance Report",14,18);doc.setFontSize(9);doc.text("Hutatma Rajguru Mahavidyalaya | Class 11th | Science | Division C",14,25);doc.autoTable({startY:32,head:[Object.keys(rows[0])],body:rows.map(r=>Object.values(r))});doc.save("attendance-report.pdf");};
  function backupObject(){return {app:"Smart Attendance System",version:3,exportedAt:new Date().toISOString(),students,records};}
  $("downloadBackup").onclick=()=>downloadBlob(new Blob([JSON.stringify(backupObject(),null,2)],{type:"application/json"}),"smart-attendance-backup.json");
  $("restoreFile").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!Array.isArray(data.students)||!data.records||typeof data.records!=="object")throw Error("Invalid backup format");if(!confirm("Restore this backup? Current students and attendance will be replaced."))return;students=data.students;records=data.records;save();renderDashboard();toast("Backup restored.");}catch(err){toast("Could not restore: invalid backup file.");}e.target.value="";};
  $("clearData").onclick=()=>{if(!confirm("Delete ALL students and attendance records from this browser? This cannot be undone."))return;students=[];records={};save();renderDashboard();toast("All app data cleared.");};
  function toggleTheme(){document.body.classList.toggle("dark");localStorage.setItem("smartAttendanceTheme",document.body.classList.contains("dark")?"dark":"light");$("themeBtn").textContent=document.body.classList.contains("dark")?"☀":"☾";}
  if(localStorage.getItem("smartAttendanceTheme")==="dark"){document.body.classList.add("dark");$("themeBtn").textContent="☀";}
  $("themeBtn").onclick=toggleTheme;$("settingsTheme").onclick=toggleTheme;
  renderDashboard();renderStudents();
  if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(()=>{}));}
})();