import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// STEP 1: Supabase project URL અને anon/public key અહીં મૂકો.
// આ key browser માં દેખાય છે; તેથી SQL માં આપેલી RLS policies ફરજિયાત રાખો.
// ક્યારેય service_role key અહીં ન મૂકશો.
const SUPABASE_URL = "https://roawpybddpjsznlhdmqq.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "sb_publishable_UFKl5GWaLaRI8JHToYqXtA_9OunupKf";

const configured = !SUPABASE_URL.startsWith("PASTE_") && !SUPABASE_ANON_KEY.startsWith("PASTE_");
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const $ = (id) => document.getElementById(id);
let currentUser = null;
let complaints = [];

const today = new Date().toISOString().slice(0,10);
$("todayLabel").textContent = new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});

function message(id, text, good=false){ const el=$(id); if(el){el.textContent=text;el.style.color=good?"#16865b":"#c2413b";} }
function esc(value=""){ return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function showApp(user){
  currentUser=user;
  $("loginView").classList.add("hidden"); $("appView").classList.remove("hidden");
  $("logoutBtn").classList.remove("hidden"); $("userEmail").textContent=user.email||"Logged in";
  loadAll();
}
function showLogin(){ $("appView").classList.add("hidden"); $("loginView").classList.remove("hidden"); $("logoutBtn").classList.add("hidden"); $("userEmail").textContent=""; }
async function loadAll(){ await Promise.all([loadComplaints(),loadTasks(),loadHistory()]); }

$("loginForm").addEventListener("submit", async e=>{
  e.preventDefault();
  if(!configured){message("loginMessage","પહેલા app.js માં Supabase URL અને anon key ઉમેરો.");return;}
  message("loginMessage","Login થઈ રહ્યું છે...",true);
  const {data,error}=await supabase.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
  if(error){message("loginMessage",error.message);return;}
  message("loginMessage","Login સફળ!",true); showApp(data.user);
});
$("logoutBtn").addEventListener("click",async()=>{await supabase.auth.signOut();showLogin();});
if(!configured){message("loginMessage","Setup બાકી છે: app.js માં Supabase URL અને anon key ઉમેરો.");}
else{
  const {data:{session}}=await supabase.auth.getSession();
  if(session) showApp(session.user);
  supabase.auth.onAuthStateChange((_event,session)=>{if(session)showApp(session.user);else showLogin();});
}

document.querySelectorAll(".tab").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===btn));
  ["complaints","tasks","history"].forEach(name=>$(name+"Panel").classList.toggle("hidden",name!==btn.dataset.tab));
}));
document.querySelectorAll("[data-close]").forEach(btn=>btn.addEventListener("click",()=>$(btn.dataset.close).close()));

async function loadComplaints(){
  if(!supabase||!currentUser)return;
  const {data,error}=await supabase.from("complaints").select("*").order("created_at",{ascending:false});
  if(error){$("complaintList").innerHTML=`<div class="empty">Error: ${esc(error.message)}</div>`;return;}
  complaints=data||[]; renderComplaints(); updateStats();
}
function updateStats(){
  $("totalCount").textContent=complaints.length;
  $("pendingCount").textContent=complaints.filter(c=>["New","Forwarded","Staff Assigned"].includes(c.status)).length;
  $("progressCount").textContent=complaints.filter(c=>c.status==="In Progress").length;
  $("closedCount").textContent=complaints.filter(c=>c.status==="Closed").length;
}
function pill(status){
  const cls=status==="Closed"||status==="Completed"||status==="Resolved"?"green":status==="In Progress"?"blue":status==="New"||status==="Pending"?"amber":"";
  return `<span class="pill ${cls}">${esc(status||"—")}</span>`;
}
function renderComplaints(){
  const q=$("complaintSearch").value.toLowerCase(), st=$("statusFilter").value;
  const rows=complaints.filter(c=>(!st||c.status===st)&&[c.complaint_no,c.customer_name,c.consumer_no,c.phone].join(" ").toLowerCase().includes(q));
  if(!rows.length){$("complaintList").innerHTML='<div class="empty">કોઈ ફરિયાદ મળી નથી. “નવી ફરિયાદ” બટનથી શરૂઆત કરો.</div>';return;}
  $("complaintList").innerHTML=`<table><thead><tr><th>Complaint</th><th>Customer</th><th>Complaint / Date</th><th>Forward To</th><th>Stage</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(c=>`
  <tr><td><strong>${esc(c.complaint_no||"—")}</strong></td><td><strong>${esc(c.customer_name)}</strong><span class="subline">${esc(c.consumer_no||"")}</span></td><td>${esc(c.description)}<span class="subline">${esc(c.received_date||"")}</span></td><td>${esc(c.assigned_to||"Not assigned")}</td><td>${esc(c.stage||"—")}</td><td>${pill(c.status)}</td><td><button class="action-btn" data-edit-complaint="${c.id}">Edit / Update</button></td></tr>`).join("")}</tbody></table>`;
  document.querySelectorAll("[data-edit-complaint]").forEach(b=>b.addEventListener("click",()=>editComplaint(b.dataset.editComplaint)));
}
$("complaintSearch").addEventListener("input",renderComplaints); $("statusFilter").addEventListener("change",renderComplaints);

function openComplaint(c=null){
  $("complaintForm").reset(); $("complaintId").value=c?.id||"";
  $("complaintModalTitle").textContent=c?"ફરિયાદ Update કરો":"નવી ફરિયાદ";
  $("customerName").value=c?.customer_name||""; $("consumerNo").value=c?.consumer_no||""; $("phone").value=c?.phone||"";
  $("receivedDate").value=c?.received_date||today; $("description").value=c?.description||"";
  $("assignedTo").value=c?.assigned_to||""; $("stage").value=c?.stage||"New Complaint";
  $("complaintStatus").value=c?.status||"New"; $("nextAction").value=c?.next_action||""; $("remarks").value=c?.remarks||"";
  message("complaintFormMessage",""); $("complaintDialog").showModal();
}
function editComplaint(id){const c=complaints.find(x=>x.id===id);if(c)openComplaint(c);}
$("newComplaintBtn").addEventListener("click",()=>openComplaint());
$("complaintForm").addEventListener("submit",async e=>{
  e.preventDefault(); if(!supabase||!currentUser)return;
  const id=$("complaintId").value;
  const payload={customer_name:$("customerName").value.trim(),consumer_no:$("consumerNo").value.trim(),phone:$("phone").value.trim(),received_date:$("receivedDate").value,description:$("description").value.trim(),assigned_to:$("assignedTo").value.trim(),stage:$("stage").value,status:$("complaintStatus").value,next_action:$("nextAction").value.trim(),remarks:$("remarks").value.trim(),updated_by:currentUser.id};
  const result=id?await supabase.from("complaints").update(payload).eq("id",id):await supabase.from("complaints").insert({...payload,created_by:currentUser.id});
  if(result.error){message("complaintFormMessage",result.error.message);return;}
  $("complaintDialog").close();message("appMessage","ફરિયાદ સફળતાપૂર્વક સેવ થઈ.",true);await loadAll();
});

async function loadTasks(){
  if(!supabase||!currentUser)return;
  const {data,error}=await supabase.from("daily_tasks").select("*").order("work_date",{ascending:false});
  if(error){$("taskList").innerHTML=`<div class="empty">Error: ${esc(error.message)}</div>`;return;}
  if(!data?.length){$("taskList").innerHTML='<div class="empty">હજુ કોઈ દૈનિક કામ નોંધાયેલું નથી.</div>';return;}
  $("taskList").innerHTML=`<table><thead><tr><th>Date</th><th>Work</th><th>Assigned To</th><th>Status</th><th>Remarks</th><th>Action</th></tr></thead><tbody>${data.map(t=>`<tr><td>${esc(t.work_date)}</td><td><strong>${esc(t.title)}</strong></td><td>${esc(t.assigned_to||"—")}</td><td>${pill(t.status)}</td><td>${esc(t.remarks||"—")}</td><td><button class="action-btn" data-edit-task="${t.id}">Edit</button></td></tr>`).join("")}</tbody></table>`;
  document.querySelectorAll("[data-edit-task]").forEach(b=>b.addEventListener("click",()=>openTask(data.find(t=>t.id===b.dataset.editTask))));
}
function openTask(t=null){
  $("taskForm").reset();$("taskId").value=t?.id||"";$("taskTitle").value=t?.title||"";$("taskDate").value=t?.work_date||today;
  $("taskAssigned").value=t?.assigned_to||"";$("taskStatus").value=t?.status||"Pending";$("taskRemarks").value=t?.remarks||"";
  message("taskFormMessage","");$("taskDialog").showModal();
}
$("newTaskBtn").addEventListener("click",()=>openTask());
$("taskForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!supabase||!currentUser)return;
  const id=$("taskId").value,payload={title:$("taskTitle").value.trim(),work_date:$("taskDate").value,assigned_to:$("taskAssigned").value.trim(),status:$("taskStatus").value,remarks:$("taskRemarks").value.trim(),updated_by:currentUser.id};
  const result=id?await supabase.from("daily_tasks").update(payload).eq("id",id):await supabase.from("daily_tasks").insert({...payload,created_by:currentUser.id});
  if(result.error){message("taskFormMessage",result.error.message);return;}
  $("taskDialog").close();message("appMessage","દૈનિક કામ સેવ થયું.",true);await loadTasks();
});

async function loadHistory(){
  if(!supabase||!currentUser)return;
  const {data,error}=await supabase.from("complaint_history").select("*").order("changed_at",{ascending:false}).limit(100);
  if(error){$("historyList").innerHTML=`<div class="empty">Error: ${esc(error.message)}</div>`;return;}
  if(!data?.length){$("historyList").innerHTML='<div class="empty">હજુ update history નથી.</div>';return;}
  $("historyList").innerHTML=data.map(h=>`<article class="history-item"><strong>${esc(h.complaint_no||"Complaint")} · ${esc(h.customer_name||"")}</strong><p>${esc(h.change_summary||"Record updated")}</p><small>${new Date(h.changed_at).toLocaleString("en-IN")} · ${esc(h.changed_by_email||"User")}</small></article>`).join("");
}
$("refreshHistory").addEventListener("click",loadHistory);
