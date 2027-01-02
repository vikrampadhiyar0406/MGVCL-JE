import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Existing BODELI SDN Supabase project settings. Never put service_role/secret key here.
const SUPABASE_URL = "https://roawpybddpjsznlhdmqq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_UFKl5GWaLaRI8JHToYqXtA_9OunupKf";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = id => document.getElementById(id);
const today = new Date().toISOString().slice(0,10);
let currentUser = null, currentDesignation = "Unknown", complaints = [], tasks = [];

$("todayLabel").textContent = new Date().toLocaleDateString("en-IN",{weekday:"short",day:"2-digit",month:"short",year:"numeric"});
const esc = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function message(id,text,good=false){const el=$(id);if(el){el.textContent=text;el.style.color=good?"#16865b":"#c2413b";}}
function designationFor(email){
  const e=(email||"").toLowerCase().trim();
  if(e==="vikrampadhiyar0406@gmail.com") return "JE1";
  if(e==="je2@gebmail.com") return "JE2";
  if(e==="de@gebmail.com") return "DE";
  return "Unmapped";
}
function showApp(user){
  currentUser=user; currentDesignation=designationFor(user.email);
  $("loginView").classList.add("hidden"); $("appView").classList.remove("hidden");
  $("logoutBtn").classList.remove("hidden");
  $("userBadge").textContent=`${user.email} · ${currentDesignation}`;
  $("complaintEditorDesignation").textContent=currentDesignation;
  if(currentDesignation==="Unmapped") message("appMessage","આ Login માટે Designation mapping નથી. Administrator નો સંપર્ક કરો.");
  loadAll();
}
function showLogin(){currentUser=null;currentDesignation="Unknown";$("appView").classList.add("hidden");$("loginView").classList.remove("hidden");$("logoutBtn").classList.add("hidden");$("userBadge").textContent="";}
async function loadAll(){await Promise.all([loadComplaints(),loadTasks(),loadHistory()]);renderDashboard();}
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();message("loginMessage","Login થઈ રહ્યું છે...",true);
  const {data,error}=await supabase.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
  if(error){message("loginMessage",error.message);return;} showApp(data.user);
});
$("logoutBtn").addEventListener("click",async()=>{await supabase.auth.signOut();showLogin();});
const {data:{session}}=await supabase.auth.getSession();if(session)showApp(session.user);
supabase.auth.onAuthStateChange((_event,s)=>{if(s)showApp(s.user);else showLogin();});

document.querySelectorAll(".tab").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===btn));
  ["dashboardPanel","complaintsPanel","closedPanel","tasksPanel","completedPanel","historyPanel"].forEach(id=>$(id).classList.toggle("hidden",id!==btn.dataset.tab));
}));
document.querySelectorAll("[data-close]").forEach(btn=>btn.addEventListener("click",()=>$(btn.dataset.close).close()));
$("refreshBtn").addEventListener("click",loadAll);
$("refreshHistory").addEventListener("click",loadHistory);

function pill(status){
  const cls=["Closed","Completed","Resolved"].includes(status)?"green":status==="In Progress"?"blue":["New","Pending","Forwarded","Staff Assigned"].includes(status)?"amber":"";
  return `<span class="pill ${cls}">${esc(status||"—")}</span>`;
}
async function loadComplaints(){
  if(!currentUser)return;
  const {data,error}=await supabase.from("complaints").select("*").order("created_at",{ascending:false});
  if(error){$("complaintList").innerHTML=`<div class="empty">Error: ${esc(error.message)}</div>`;return;}
  complaints=data||[];renderComplaints();renderClosed();updateStats();renderDashboard();
}
function updateStats(){
  $("totalCount").textContent=complaints.length;
  $("pendingCount").textContent=complaints.filter(c=>["New","Forwarded","Staff Assigned","Pending"].includes(c.status)).length;
  $("progressCount").textContent=complaints.filter(c=>c.status==="In Progress").length;
  $("closedCount").textContent=complaints.filter(c=>c.status==="Closed").length;
  $("todoCount").textContent=tasks.filter(t=>t.status!=="Completed").length;
  $("completedCount").textContent=tasks.filter(t=>t.status==="Completed").length;
}
function complaintTable(rows){
  if(!rows.length)return '<div class="empty">કોઈ રેકોર્ડ નથી.</div>';
  return `<table><thead><tr><th>Complaint</th><th>Customer</th><th>Complaint / Date</th><th>Forward To</th><th>Stage</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(c=>`<tr><td><strong>${esc(c.complaint_no||"—")}</strong></td><td><strong>${esc(c.customer_name)}</strong><span class="subline">${esc(c.consumer_no||"")}</span></td><td>${esc(c.description)}<span class="subline">${esc(c.received_date||"")}</span></td><td>${esc(c.assigned_to||"—")}</td><td>${esc(c.stage||"—")}</td><td>${pill(c.status)}</td><td><button class="action-btn" data-edit-complaint="${c.id}">Edit / Update</button></td></tr>`).join("")}</tbody></table>`;
}
function renderComplaints(){
  const q=$("complaintSearch").value.toLowerCase(),st=$("statusFilter").value;
  const rows=complaints.filter(c=>c.status!=="Closed"&&(!st||c.status===st)&&[c.complaint_no,c.customer_name,c.consumer_no,c.phone,c.description].join(" ").toLowerCase().includes(q));
  $("complaintList").innerHTML=complaintTable(rows);
  document.querySelectorAll("[data-edit-complaint]").forEach(b=>b.addEventListener("click",()=>openComplaint(complaints.find(c=>c.id===b.dataset.editComplaint))));
}
function renderClosed(){
  const rows=complaints.filter(c=>c.status==="Closed");
  $("closedList").innerHTML=complaintTable(rows);
  document.querySelectorAll("#closedList [data-edit-complaint]").forEach(b=>b.addEventListener("click",()=>openComplaint(complaints.find(c=>c.id===b.dataset.editComplaint))));
}
$("complaintSearch").addEventListener("input",renderComplaints);$("statusFilter").addEventListener("change",renderComplaints);
function openComplaint(c=null){
  $("complaintForm").reset();$("complaintId").value=c?.id||"";
  $("complaintModalTitle").textContent=c?"ફરિયાદ Update કરો":"નવી ફરિયાદ";
  $("customerName").value=c?.customer_name||"";$("consumerNo").value=c?.consumer_no||"";$("phone").value=c?.phone||"";
  $("receivedDate").value=c?.received_date||today;$("description").value=c?.description||"";
  $("assignedTo").value=c?.assigned_to||"";$("stage").value=c?.stage||"New Complaint";
  $("complaintStatus").value=c?.status||"New";$("nextAction").value=c?.next_action||"";$("remarks").value=c?.remarks||"";
  $("complaintEditorDesignation").textContent=currentDesignation;
  message("complaintFormMessage","");$("complaintDialog").showModal();
}
$("newComplaintBtn").addEventListener("click",()=>openComplaint());
$("complaintForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!currentUser)return;
  const id=$("complaintId").value;
  const payload={customer_name:$("customerName").value.trim(),consumer_no:$("consumerNo").value.trim(),phone:$("phone").value.trim(),received_date:$("receivedDate").value,description:$("description").value.trim(),assigned_to:$("assignedTo").value.trim(),stage:$("stage").value,status:$("complaintStatus").value,next_action:$("nextAction").value.trim(),remarks:$("remarks").value.trim(),updated_by:currentUser.id};
  const result=id?await supabase.from("complaints").update(payload).eq("id",id):await supabase.from("complaints").insert({...payload,created_by:currentUser.id});
  if(result.error){message("complaintFormMessage",result.error.message);return;}
  $("complaintDialog").close();message("appMessage",`ફરિયાદ સેવ થઈ. Updated By: ${currentDesignation}`,true);await loadAll();
});

async function loadTasks(){
  if(!currentUser)return;
  const {data,error}=await supabase.from("daily_tasks").select("*").order("work_date",{ascending:false});
  if(error){$("taskList").innerHTML=`<div class="empty">Error: ${esc(error.message)}</div>`;return;}
  tasks=data||[];renderTasks();updateStats();renderDashboard();
}
function taskTable(rows){
  if(!rows.length)return '<div class="empty">કોઈ કામ નોંધાયેલું નથી.</div>';
  return `<table><thead><tr><th>Date</th><th>Work</th><th>Assigned To</th><th>Status</th><th>Remarks</th><th>Action</th></tr></thead><tbody>${rows.map(t=>`<tr><td>${esc(t.work_date)}</td><td><strong>${esc(t.title)}</strong></td><td>${esc(t.assigned_to||"—")}</td><td>${pill(t.status)}</td><td>${esc(t.remarks||"—")}</td><td><button class="action-btn" data-edit-task="${t.id}">Edit</button></td></tr>`).join("")}</tbody></table>`;
}
function renderTasks(){
  const pending=tasks.filter(t=>t.status!=="Completed"),done=tasks.filter(t=>t.status==="Completed");
  $("taskList").innerHTML=taskTable(pending);$("completedList").innerHTML=taskTable(done);
  document.querySelectorAll("[data-edit-task]").forEach(b=>b.addEventListener("click",()=>openTask(tasks.find(t=>t.id===b.dataset.editTask))));
}
function openTask(t=null){
  $("taskForm").reset();$("taskId").value=t?.id||"";$("taskTitle").value=t?.title||"";$("taskDate").value=t?.work_date||today;
  $("taskAssigned").value=t?.assigned_to||"";$("taskStatus").value=t?.status||"Pending";$("taskRemarks").value=t?.remarks||"";
  message("taskFormMessage","");$("taskDialog").showModal();
}
$("newTaskBtn").addEventListener("click",()=>openTask());
$("taskForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!currentUser)return;
  const id=$("taskId").value,payload={title:$("taskTitle").value.trim(),work_date:$("taskDate").value,assigned_to:$("taskAssigned").value.trim(),status:$("taskStatus").value,remarks:$("taskRemarks").value.trim(),updated_by:currentUser.id};
  const result=id?await supabase.from("daily_tasks").update(payload).eq("id",id):await supabase.from("daily_tasks").insert({...payload,created_by:currentUser.id});
  if(result.error){message("taskFormMessage",result.error.message);return;}
  $("taskDialog").close();message("appMessage","દૈનિક કામ સેવ થયું.",true);await loadTasks();
});
function renderDashboard(){
  const open=complaints.filter(c=>c.status!=="Closed").slice(0,6);
  const todo=tasks.filter(t=>t.status!=="Completed").slice(0,6);
  $("recentComplaints").innerHTML=open.length?open.map(c=>`<div class="mini-row"><div><strong>${esc(c.complaint_no||"Complaint")} · ${esc(c.customer_name)}</strong><small>${esc(c.assigned_to||"સ્ટાફ નક્કી નથી")} · ${esc(c.received_date||"")}</small></div>${pill(c.status)}</div>`).join(""):'<div class="empty">હાલ કોઈ Open Complaint નથી.</div>';
  $("recentTasks").innerHTML=todo.length?todo.map(t=>`<div class="mini-row"><div><strong>${esc(t.title)}</strong><small>${esc(t.assigned_to||"જવાબદાર નક્કી નથી")} · ${esc(t.work_date||"")}</small></div>${pill(t.status)}</div>`).join(""):'<div class="empty">હાલ કોઈ Pending Work નથી.</div>';
}
async function loadHistory(){
  if(!currentUser)return;
  const {data,error}=await supabase.from("complaint_history").select("*").order("changed_at",{ascending:false}).limit(100);
  if(error){$("historyList").innerHTML=`<div class="empty">Error: ${esc(error.message)}</div>`;return;}
  if(!data?.length){$("historyList").innerHTML='<div class="empty">હજુ update history નથી.</div>';return;}
  $("historyList").innerHTML=data.map(h=>`<article class="history-item"><strong>${esc(h.complaint_no||"Complaint")} · ${esc(h.customer_name||"")}</strong><p>${esc(h.change_summary||"Record updated")}</p><small>${new Date(h.changed_at).toLocaleString("en-IN")} · ${esc(h.changed_by_designation||"—")} · ${esc(h.changed_by_email||"User")}</small></article>`).join("");
}
