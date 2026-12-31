// Media Workshop • card 0.1.0-beta.1 • no remote resources
const domain = "media_workshop";
const keys = "connected paused ownership active_phase percent speed_bps eta_seconds pending last_outcome storage dependencies free_gib".split(" ");
const dash = "—";
const integer = n => Number.isSafeInteger(n) && n >= 0;
const uuid = id => typeof id === "string" && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);
function check(valid) { if (!valid) throw Error("Incomplete response"); }
function el(tag, text) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  return node;
}
function label(map, key, fallback = dash) {
  return Object.hasOwn(map, key) ? map[key] : fallback;
}
function button(title, action) {
  const b = el("button", title);
  b.type = "button";
  b.onclick = action;
  return b;
}
async function bounded(promise) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error("Timeout")), 15000);
    })]);
  } finally { clearTimeout(timer); }
}

async function devices(hass) {
  const groups = new Map();
  for (const row of await bounded(hass.callWS({type:"config/entity_registry/list"}))) {
    const {device_id:id, config_entry_id:entry, unique_id:uid} = row;
    if (!id || !entry || row.platform !== domain || row.disabled_by) continue;
    const key = keys.find(k => uid === entry + "_" + k);
    if (!key) continue;
    if (!groups.has(id)) groups.set(id, {entry, ids:{}});
    const group = groups.get(id);
    check(group.entry === entry && !group.ids[key]);
    group.ids[key] = row.entity_id;
  }
  return groups;
}

class WorkshopEditor extends HTMLElement {
  setConfig(config) { this.config = config; this.draw(); }
  set hass(hass) {
    this.ha = hass;
    if (this.connection === hass.connection && this.groups) return;
    if (this.loading) return;
    this.connection = hass.connection;
    this.loading = true;
    devices(hass).then(groups => { this.groups = groups; this.draw(); })
      .catch(() => { this.textContent = "Registry unavailable. Reopen the editor."; })
      .finally(() => { this.loading = false; });
  }
  draw() {
    if (!this.groups || !this.config) return;
    const select = el("select");
    select.style.cssText = "display:block;max-width:100%;min-height:44px;font:inherit";
    select.add(new Option("Automatic · single device only", ""));
    for (const [id] of this.groups) {
      const dev = this.ha.devices?.[id];
      select.add(new Option((dev?.name_by_user || dev?.name || "Media Workshop") + " · " + id.slice(-6), id));
    }
    select.value = this.config.device_id || "";
    select.onchange = () => {
      const config = {...this.config, device_id:select.value};
      this.dispatchEvent(new CustomEvent("config-changed", {detail:{config}, bubbles:true, composed:true}));
    };
    const field = el("label", "Media Workshop device");
    field.append(select);
    this.replaceChildren(field);
  }
}

// Only static geometry enters the template. All state is assigned through DOM properties.
const marks = Array.from({length:21}, (_, index) => {
  const n = index * 5;
  const kind = index%2 ? "five" : "major";
  return `<i class="${kind} n${index}" style="left:${n}%;--angle:${(50-n)*1.05}deg">${index%2 ? "" : "<b>"+n+"</b>"}</i>`;
}).join("");
const face = `
<style>
:host{display:block;container-type:inline-size}
*{box-sizing:border-box}
ha-card{--ink:#e8e1ce;--soft:#bdb9ae;--gold:#d5bd82;--edge:#696754;--line:#393c38;
 --panel:#202425;--button:#292d2d;--green:#c6deb4;--lamp:#a8c482;--good:#1e352b;
 display:block;background:#191c1d;color:var(--ink);border:0;border-radius:16px;
 padding:clamp(10px,2.25cqw,18px);font:15px/1.4 system-ui,sans-serif;overflow-wrap:anywhere;
 font-variant-numeric:tabular-nums;box-shadow:none}
ha-card.light{background:#f1eadb;--ink:#292b23;--soft:#585547;--edge:#948561;--line:#cfc5ae;
 --panel:#e6ddc9;--button:#fffaf0;--gold:#73531e;--green:#334626;--good:#d7e2c5}
header,.row,.health,.outcome,summary,.commands,article{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
header,.health,.outcome{justify-content:space-between}
header{padding:1px 1px 12px}
.brand{display:flex;align-items:center;font-weight:620;font-size:clamp(16px,3.6cqw,20px);gap:7px}
.brand svg{flex:none}
#queue,.health,.outcome,article small,#total,.stats small,.stats span{color:var(--soft);font-size:14px}
#queue{margin-left:36px;font-size:13px}
#phase,#last{font-size:13px;max-width:100%;border-radius:16px;padding:2px 9px;background:var(--panel);color:var(--ink)}
#phase.on,#last.on{background:var(--good);color:var(--green)}
.instrument{color:#eee8d6;background:#272b23;box-shadow:inset 0 0 0 1px #575749,0 0 0 8px #101210,0 0 0 9px var(--edge);
 margin:9px 9px 21px;padding:9px;border-radius:12px}
.light .instrument{background:#494a39;box-shadow:inset 0 0 0 1px #807652,0 0 0 8px #d6c5a1,0 0 0 9px #978353}
.glass{background:#151813;border-radius:6px;padding:10px 0 7px}
.legend{font:500 11px/1.4 system-ui,sans-serif;letter-spacing:3px;text-transform:uppercase;color:#d4cbb2;text-align:center}
.scale{position:relative;margin:clamp(36px,8cqw,48px) clamp(19px,4.5cqw,38px) 0;
 height:clamp(34px,8cqw,48px);border-top:1.5px solid #cbc5aa}
i,#needle{position:absolute;top:0;transform:translateX(-50%);width:2px;height:77%}
i:after,#needle:before{position:absolute;content:"";inset:0;transform-origin:top;transform:skewX(var(--angle));background:#c2bfaa}
i.five{height:37%;width:1px}
b{position:absolute;bottom:calc(100% + 10px);left:50%;white-space:nowrap;
 transform:translateX(-50%) scaleX(.86);font:500 clamp(16px,4.55cqw,27px)/1 system-ui,sans-serif}
#needle{width:4px;top:0;height:100%;z-index:1}
#needle:before{background:#ed8050;border-radius:0 0 2px 2px;box-shadow:0 0 0 1px #151813}
#needle:after{content:"";position:absolute;top:-4px;left:-1px;width:6px;height:6px;background:#ed8050;border-radius:50%}
.motion{transition:left .2s ease-out}
.motion:before{transition:transform .2s ease-out}
.dial{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;text-align:center;gap:5px;padding-inline:4px}
#link,#worker{font-size:clamp(10px,2.4cqw,13px);letter-spacing:1.15px;text-transform:uppercase;color:#ddd6be}
#link:before,#worker:before{content:"";display:inline-block;margin-right:6px;width:8px;height:8px;
 border:1px solid #989784;border-radius:50%;vertical-align:1px}
#link.on:before{background:var(--lamp);border-color:var(--lamp)}
#worker.on:before{background:#d8b269;border-color:#d8b269}
#digits{min-width:7ch;border:1px solid #756e55;border-radius:5px;padding:3px 10px;white-space:pre;
 background:#0b0d0b;font:500 clamp(19px,4.6cqw,28px)/1.18 ui-monospace,monospace;box-shadow:inset 0 2px 3px #050605}
.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}
.stats div{background:var(--panel);border-radius:7px;padding:8px}
.stats small,.stats strong{display:block}
.stats small{text-transform:uppercase;letter-spacing:.55px;font-size:13px}
.stats strong{margin:3px 0;font-size:clamp(17px,3.9cqw,22px);font-weight:620}
.stats span{font-size:13px}
.health{border-top:1px solid var(--line);padding:16px 1px 3px}
.outcome{padding:13px 1px}
#deps.on{color:var(--green)}
#deps.on:before{content:"✓ ";font-weight:bold}
#panel{border:1px solid var(--edge);background:var(--panel);padding:0 11px;border-radius:9px}
summary{cursor:pointer;list-style:none;font-weight:600;min-height:50px}
summary::-webkit-details-marker{display:none}
summary:after{content:"";width:7px;height:7px;border-right:2px solid var(--gold);border-bottom:2px solid var(--gold);
 transform:rotate(45deg);margin:-4px 3px 0 auto}
details[open]>summary:after{transform:rotate(225deg);margin-top:4px}
#total{margin-left:auto;font-weight:400}
#panel>summary:after{margin-left:3px}
button,select,input{min-height:44px;min-width:44px;max-width:100%;font:inherit;color:inherit;
 background:var(--button);border:1px solid var(--edge);border-radius:7px;padding:6px 10px}
button{cursor:pointer}
button:hover{border-color:var(--gold)}
:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.commands:not(:empty){margin-bottom:10px}
.commands button{flex:1;min-height:50px}
.commands button:before{content:"Ⅱ";color:var(--gold);margin-right:7px;font-weight:bold}
.commands button.resume:before{content:"▶"}
.commands button.stop:before{content:"□";color:var(--gold)}
article{border-top:1px solid var(--line);padding:8px 0;flex-wrap:nowrap}
article details{flex:1;min-width:0}
article small{display:block;font-weight:400;margin-top:2px}
article summary:before{content:"›";color:var(--gold);font-size:21px}
article details[open] summary:before{transform:rotate(90deg)}
article summary:after{display:none}
article summary span{min-width:0;flex:1}
article button.cancel{color:#efac88;background:transparent;border:0;font-size:24px}
.light article button.cancel{color:#803919}
.row{padding:7px 0}
#note{color:var(--gold)}
#note:not(:empty),#content>button{margin-bottom:10px}
#content>details{border-top:1px solid var(--line)}
#content>.refresh{float:right;font-size:13px;margin:4px 0 4px 10px}
#content{display:flow-root}
#content>details summary{min-height:52px;font-size:14px}
dialog{max-width:min(380px,90vw);border:1px solid #b99a60;border-radius:12px;background:#252923;color:#fff5db;--gold:#efc076;--button:#343932}
dialog::backdrop{background:#0009}
@container(max-width:420px){
 ha-card{font-size:14px}
 .instrument{padding:5px;margin-inline:6px;box-shadow:0 0 0 5px #101210,0 0 0 6px var(--edge)}
 .light .instrument{box-shadow:0 0 0 5px #d6c5a1,0 0 0 6px var(--edge)}
 .stats{gap:5px}.stats div{padding:6px}.stats strong{font-size:16px}
 .stats small,.stats span,#total,.health,.outcome{font-size:12px}
 #digits{padding-inline:5px}#link,#worker{letter-spacing:.5px}
 .commands button{padding-inline:4px}
}
@container(max-width:360px){.n2 b,.n6 b,.n10 b,.n14 b,.n18 b{display:none}
 #phase{font-size:12px;padding-inline:5px}#panel{padding-inline:7px}}
@container(max-width:285px){.scale{display:none}.stats,.dial{grid-template-columns:1fr}}
@container(min-width:850px){
 .side .glass{display:grid;grid-template-columns:1fr 190px;gap:0 8px;align-items:center}
 .side .dial{grid-column:2;grid-row:1/3;display:flex;flex-direction:column}
 .side #needle{height:85%}
}
@media(prefers-reduced-motion:reduce){.motion,.motion:before{transition:none}}
@media(forced-colors:active){i:after,#needle:before{background:CanvasText;forced-color-adjust:none}#needle:before{background:Highlight}}
</style>
<ha-card>
<header><div><div class="brand"><svg width="29" height="29" viewBox="0 0 64 64" aria-hidden="true">
<rect x="2" y="2" width="60" height="60" rx="10" fill="#252923" stroke="#b99a60" stroke-width="3"/>
<path transform="translate(8 14)" fill="none" stroke="#e9dfc9" stroke-width="5" d="M2 30 11 7l8 21 8-21 8 21 10-23"/>
<path stroke="#df8854" stroke-width="3" d="M10 52h44"/></svg>Media Workshop</div><div id="queue"></div></div><span id="phase" role="status"></span></header>
<div class="instrument"><div class="glass">
<div class="legend">Transfer</div>
<div class="scale" aria-hidden="true">${marks}<div id="needle" hidden></div></div>
<div class="dial" role="group" aria-label="Instrument status">
<span id="link" role="status"></span><div id="meter" aria-label="Transfer progress"><div id="digits" aria-hidden="true"></div></div>
<span id="worker" role="status"></span></div>
</div></div>
<div class="stats">
<div><small>Speed</small><strong id="speed"></strong><span id="units"></span></div>
<div><small>ETA</small><strong id="eta"></strong><span>Remaining</span></div>
<div><small>Queue</small><strong id="count"></strong><span>Pending</span></div></div>
<div id="commands" class="commands"></div>
<details id="panel"><summary>Download queue<span id="total"></span></summary>
<div id="note" role="status"></div><div id="content"></div></details>
<div class="outcome">Previous attempt<span id="last"></span></div>
<div class="health"><span id="storage"></span><span id="deps"></span></div>
<dialog aria-labelledby="question"><p id="question"></p><div class="row"><button id="keep" autofocus>Keep job</button><button id="confirm">Cancel job</button></div></dialog>
</ha-card>`;

function speed(n, unit) {
  if (n == null) return dash;
  if (unit !== "B/s") return /^(?:[kKMGT]i?)?(?:bit|B|b)\/s$/.test(unit) ? n+" "+unit : dash;
  let i = 0;
  while (n >= 1024 && i < 4) { n /= 1024; i++; }
  return +n.toFixed(2)+" "+["B","KiB","MiB","GiB","TiB"][i]+"/s";
}
function duration(n, unit) {
  const scale = label({s:1,min:60,h:3600,d:86400}, unit, null);
  if (n == null || !scale) return dash;
  const s = Math.round(n*scale);
  const parts = [Math.floor(s/60)%60,s%60];
  if (s>=3600) parts.unshift(Math.floor(s/3600));
  return parts.map((x,i)=>String(x).padStart(i ? 2 : 1,"0")).join(":");
}
const phases = {extracting:"Extracting", preparing:"Preparing", downloading:"Downloading",
  transfer_finished:"Transfer finished", post_processing:"Post-processing", verifying:"Verifying"};
const outcomes = {succeeded:"Completed", skipped:"Skipped", failed:"Failed", interrupted:"Interrupted", cancelled:"Cancelled"};
const scopes = ["queue","pause","move","cancel","select"];

class Workshop extends HTMLElement {
  static getConfigElement() { return el("media-workshop-editor"); }
  static getStubConfig() { return {}; }
  getCardSize() { return 7; }
  getGridOptions() { return {columns:12, rows:"auto", min_columns:6}; }
  constructor() {
    super();
    this.attachShadow({mode:"open"}).innerHTML = face;
    this.$ = id => this.shadowRoot.getElementById(id);
    this.card = this.shadowRoot.querySelector("ha-card");
    this.dialog = this.shadowRoot.querySelector("dialog");
    this.generation = 0;
    this.$("panel").ontoggle = () => { this.reset(); this.draw(); };
    this.$("keep").onclick = () => this.dialog.close();
    this.offline = () => { this.off = true; this.discover(); };
    this.online = () => { this.off = false; this.discover(); };
  }
  setConfig(config) {
    this.config = config;
    this.card.classList.toggle("side", config.layout === "side");
    this.discover();
  }
  connectedCallback() { this.watch(); }
  disconnectedCallback() { this.unwatch(); this.discover(); }
  unwatch() {
    this.connection?.removeEventListener?.("disconnected", this.offline);
    this.connection?.removeEventListener?.("ready", this.online);
    this.connection = null;
  }
  watch() {
    if (!this.isConnected || !this.ha) return;
    this.unwatch();
    this.connection = this.ha.connection;
    this.connection?.addEventListener?.("disconnected", this.offline);
    this.connection?.addEventListener?.("ready", this.online);
    this.online();
  }
  set hass(ha) {
    const previous = this.ha;
    this.ha = ha;
    this.card.classList.toggle("light", ha.themes?.darkMode === false);
    if (!previous || previous.connection !== ha.connection || previous.user?.id !== ha.user?.id ||
        previous.connected !== ha.connected || previous.entities !== ha.entities) this.watch();
    else this.draw();
  }
  async discover() {
    const token = this.lookup = {};
    this.device = null;
    this.shadowRoot.querySelector(".brand").lastChild.nodeValue = "Media Workshop";
    this.message = this.off || this.ha?.connected === false ? "Disconnected" : "Loading";
    this.draw();
    if (!this.ha || !this.config || !this.isConnected || this.off || this.ha.connected === false) return;
    try {
      const groups = await devices(this.ha);
      if (token !== this.lookup) return;
      const id = this.config.device_id || (groups.size === 1 && groups.keys().next().value);
      this.device = groups.get(id);
      // A short registry suffix disambiguates otherwise identical panels.
      this.shadowRoot.querySelector(".brand").lastChild.nodeValue =
        "Media Workshop" + (this.device && groups.size > 1 ? " · " + id.slice(-6) : "");
      this.message = groups.size ? "Select device in editor" : "No device found";
    } catch {
      if (token !== this.lookup) return;
      this.message = "Registry unavailable";
    }
    this.draw();
  }
  text(id, value) {
    if (this.$(id).textContent !== value) this.$(id).textContent = value;
  }
  draw() {
    const sensor = key => this.ha?.states[this.device?.ids[key]];
    const connected = !!this.device && sensor("connected")?.state === "on";
    const allowed = connected && !!this.ha.user?.is_admin && !this.preview && !!this.ha.services?.[domain]?.access;
    const refresh = allowed !== this.allowed || connected !== this.connected;
    this.connected = connected;
    this.allowed = allowed;
    if (refresh) this.reset();
    if (this.snapshot && Date.now() >= this.snapshot.expires)
      return this.retry("Snapshot expired. Refresh before acting.");
    const state = key => connected ? sensor(key)?.state : null;
    const unit = key => sensor(key)?.attributes?.unit_of_measurement;
    const number = key => {
      const raw = state(key);
      return /^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(raw) && Number.isFinite(+raw) ? +raw : null;
    };
    const worker = state("ownership");
    const locked = worker === "locked";
    this.text("link", connected ? "Online" : this.device ? "Offline or stale" : this.message);
    this.$("link").classList.toggle("on", connected);
    this.text("worker",label({locked:"Busy",stopped:"Stopped",blocked:"Blocked"},worker,"Unknown"));
    this.$("worker").setAttribute("aria-label","Worker "+(locked ? "active" : this.$("worker").textContent));
    this.$("worker").title = locked ? "Worker active" : "Worker "+this.$("worker").textContent;
    this.$("worker").classList.toggle("on", locked);
    const paused = this.snapshot?.access.paused ?? label({on:true,off:false},state("paused"),null);
    this.text("queue", paused == null ? "Queue unknown" : paused ? "Queue paused" : "Queue open");
    const phase = state("active_phase");
    const cancelling = this.snapshot?.queue?.active?.state === "cancelling";
    const moving = locked && phase === "downloading" && !cancelling;
    let current = locked ? label(phases,phase,"Awaiting phase") :
      worker === "stopped" ? paused ? "Paused" : "Idle" : "Unknown phase";
    if (cancelling) current = "Cancelling";
    const value = number("percent");
    const pct = moving && unit("percent")==="%" && value != null && value <= 100 ? value : null;
    this.text("phase", moving && pct == null ? "Downloading · progress unavailable" : current);
    this.$("phase").classList.toggle("on",moving);
    this.meter(pct,moving);
    const [rate,units] = (moving ? speed(number("speed_bps"),unit("speed_bps")) : dash).split(" ");
    this.text("speed",rate);
    this.text("units",units || "Rate");
    this.text("eta",moving ? duration(number("eta_seconds"),unit("eta_seconds")) : dash);
    const pending = number("pending");
    this.text("count",integer(pending) ? String(pending).padStart(2,"0") : dash);
    this.text("total",integer(pending) ? pending+" pending" : dash);
    this.text("last",label(outcomes,state("last_outcome")));
    this.$("last").classList.toggle("on",state("last_outcome")==="succeeded");
    this.$("deps").classList.toggle("on",state("dependencies")==="ok");
    const free = number("free_gib");
    this.text("storage","Storage · "+label({ok:"OK",low:"Low"},state("storage"))+
      (free != null && unit("free_gib")==="GiB" ? " ("+Math.floor(free)+" GiB free)" : ""));
    this.text("deps","Dependencies · "+label({ok:"OK",missing:"Missing",advisory:"Advisory"},state("dependencies")));
  }
  meter(n, moving) {
    const needle = this.$("needle"), meter = this.$("meter");

    if (n !== this.last) {
      needle.classList.toggle("motion", n != null && this.last != null && n > this.last);
      needle.hidden = n == null;
      if (n != null) {
        needle.style.left = n+"%";
        needle.style.setProperty("--angle", (50-n)*1.05+"deg");
      }
      const digits = n == null ? "  —  " : n > 0 && n < .05 ? " <0.1" :
        Math.min(n, n < 100 ? 99.9 : 100).toFixed(1).padStart(5);
      this.$("digits").replaceChildren(...[...digits.trim(),"%"].map(c=>el("span",c)));
    }
    this.last = n;
    if (moving) meter.setAttribute("role","progressbar");
    else meter.removeAttribute("role");
    if (n == null) meter.removeAttribute("aria-valuenow");
    else meter.setAttribute("aria-valuenow",n);
  }

  clear() {
    this.generation++;
    clearTimeout(this.timer);
    this.dialog.close();
    this.$("confirm").onclick = null;
    this.text("question","");
    this.snapshot = null;
    if (this.$("content").contains(this.shadowRoot.activeElement) || this.$("commands").contains(this.shadowRoot.activeElement))
      this.$("panel").querySelector("summary").focus({preventScroll:true});
    this.$("commands").replaceChildren();
    this.$("content").replaceChildren();
  }
  reset(message = "") {
    this.clear();
    this.text("note",message);
    if (!this.$("panel").open || !this.isConnected) return;
    if (this.writing) return this.text("note","Waiting for confirmation…");
    if (!this.connected) return this.text("note","Observation unavailable. Details cleared.");
    if (!this.allowed) return this.text("note","Monitoring only. Signed controls require an authorized HA administrator.");
    this.read(0, null, message);
  }
  async call(service, fields) {
    check(this.allowed && !this.preview && this.isConnected && this.$("panel").open);
    const result = await bounded(this.ha.callWS({type:"call_service", domain, service,
      service_data:{entry_id:this.device.entry,...fields}, return_response:true}));
    check(result?.response && typeof result.response === "object");
    return result.response;
  }
  retry(message) {
    this.clear();
    this.text("note",message);
    this.$("content").append(button("Refresh",()=>this.reset()));
    this.draw();
  }
  async read(offset, revision, message = "") {
    this.clear();
    this.draw();
    const gen = this.generation;
    const start = Date.now();
    this.text("note",message || "Checking signed access…");
    try {
      const access = await this.call("access",{});
      if (gen !== this.generation) return;
      const grants = access.permissions;
      check(Array.isArray(grants) && grants.every(g=>scopes.includes(g)) &&
            integer(access.revision) && typeof access.paused === "boolean");
      let queue;
      if (grants.includes("queue")) {
        check(revision == null || revision === access.revision);
        queue = await this.call("queue",{offset,revision:access.revision});
        if (gen !== this.generation) return;
        check(queue.revision === access.revision && queue.paused === access.paused);
        validatePage(queue,offset);
        if (queue.active !== null) validateJob(queue.active,null);
        queue.items.forEach((job,i)=>validateJob(job,offset+i+1));
      }
      check(Date.now() < start+30000);
      this.snapshot = {access,queue,expires:start+30000};
      this.valid(gen);
      this.render(gen,offset);
      this.draw();
      this.text("note",message);
      this.timer = setTimeout(()=>this.retry("Snapshot expired. Refresh before acting."),this.snapshot.expires-Date.now());
    } catch {
      if (gen === this.generation) this.retry((message+" Signed details unavailable. Check grants, connection or changed queue.").trim());
    }
  }
  valid(gen) {
    check(gen === this.generation && this.snapshot && Date.now() < this.snapshot.expires && !this.writing);
  }
  async write(gen, action, data) {
    if (gen !== this.generation || this.writing) return;
    if (Date.now() >= this.snapshot.expires) return this.retry("Snapshot expired.");
    this.clear();
    this.draw();
    const ticket = this.generation;
    this.writing = true;
    this.text("note","Waiting for confirmation…");
    let message;
    try {
      const result = await this.call(action,data);
      if (action === "select_profile") {
        check(result.selected.id === data.profile && result.selected.version === data.version && uuid(result.selected.request));
        message = "HA preference saved.";
      } else {
        check(integer(result.revision) && typeof result.accepted === "boolean" &&
          ["none","started","existing","blocked","unconfirmed"].includes(result.wake) &&
          (!result.accepted || action === "cancel"));
        message = result.accepted ? "Cancellation requested. Check worker state." : "Change confirmed.";
        if (["blocked","unconfirmed"].includes(result.wake)) message += " Check worker startup.";
      }
    } catch {
      message = "No confirmation. Check for stale state, denied access or connection loss before retrying.";
    } finally {
      this.writing = false;
      this.reset(ticket===this.generation ? message : "Review refreshed state before retrying.");
    }
  }

  render(gen,offset) {
    const {access,queue} = this.snapshot;
    const has = scope => access.permissions.includes(scope);
    const root = this.$("content");
    const bar = this.$("commands");
    if (has("pause")) {
      const toggle = button(access.paused ? "Resume queue" : "Pause queue",
        ()=>this.write(gen,access.paused ? "resume" : "pause",{expected_version:access.revision}));
      if (access.paused) toggle.className = "resume";
      bar.append(toggle);
    }
    if (!queue) root.append(el("p","Queue detail permission unavailable."));
    else {
      if (!queue.active && !queue.items.length) root.append(el("p","No jobs on this page."));
      for (const job of [queue.active,...queue.items].filter(Boolean)) {
        const row = el("article");
        row.setAttribute("aria-label","Job "+job.id);
        const state = job.position ? "Pending "+job.position : job.state === "running" ? "Active" : "Cancelling";
        const detail = el("details");
        const summary = el("summary");
        const title = el("span",state+" · #"+job.id.slice(-8));
        title.append(el("small",(job.profile || "Legacy profile")+" · "+["Lowest","Low","Normal","High","Highest"][job.priority+2]));
        summary.append(title);
        detail.append(summary,el("small",job.id));
        row.append(detail);
        if (job.position && has("move") && job.operations.includes("move")) {
          const form = el("div");
          form.className = "row";
          const priority = el("select");
          for (let n=2;n>=-2;n--) priority.add(new Option("Priority "+n,n));
          priority.value = job.priority;
          priority.setAttribute("aria-label","Priority for "+job.id);
          const position = el("input");
          position.type = "number";
          position.min = "1";
          position.max = "2147483647";
          position.placeholder = "Last";
          position.style.width = "6em";
          const field = el("label","Rank within priority ");
          field.append(position);
          form.append(priority,field,button("Move",()=>{
            if (!position.reportValidity()) return;
            const fields = {job:job.id,priority:+priority.value,expected_version:queue.revision};
            if (position.value) fields.position = +position.value;
            this.write(gen,"move",fields);
          }));
          detail.append(form);
        }
        if (has("cancel") && job.operations.includes("cancel") && job.state !== "cancelling") {
          const cancel = button(job.position ? "×" : "Cancel active",()=>{
            this.text("question",`Cancel ${state.toLowerCase()} job ${job.id}?`);
            this.$("confirm").onclick = () => this.write(gen,"cancel",{job:job.id,expected_version:job.version});
            this.dialog.showModal();
          });
          cancel.className = job.position ? "cancel" : "stop";
          cancel.setAttribute("aria-label","Cancel "+state.toLowerCase()+" job "+job.id);
          (job.position ? row : bar).append(cancel);
        }
        root.append(row);
      }
      if (offset) root.append(button("Previous",()=>this.read(offset-5,queue.revision)));
      if (queue.next_offset) root.append(button("Next",()=>this.read(queue.next_offset,queue.revision)));
    }
    const refresh = button("Refresh",()=>this.reset());
    refresh.className = "refresh";
    root.append(refresh);
    if (has("select")) {
      const advanced = el("details");
      const panel = el("div");
      advanced.append(el("summary","Advanced · HA preference"),el("p",
        "Stored for this HA client only. HA cannot submit downloads. Desktop, clipboard and web defaults and existing jobs stay unchanged."),panel);
      advanced.ontoggle = () => {
        if (advanced.open && !panel.childElementCount) this.profiles(panel,gen);
      };
      root.append(advanced);
    }
  }
  async profiles(panel,gen,offset=0,revision) {
    try {
      this.valid(gen);
      panel.replaceChildren(el("p","Loading profiles…"));
      const page = await this.call("profiles",offset ? {offset,revision} : {});
      this.valid(gen);
      validatePage(page,offset);
      check(!offset || revision === page.revision);
      const {selected} = page;
      check(selected === null || (uuid(selected.id) && integer(selected.version) && uuid(selected.request)));
      const pick = el("select");
      pick.setAttribute("aria-label","HA profile preference");
      pick.add(new Option("Choose profile",""));
      for (const item of page.items) {
        check(uuid(item.id) && integer(item.version) && caption(item.name));
        pick.add(new Option(item.name+" · v"+item.version,item.id));
      }
      const current = selected && page.items.find(i=>i.id===selected.id && i.version===selected.version);
      const line = selected ? (current?.name || selected.id)+" · v"+selected.version : "None";
      panel.replaceChildren(el("p","Stored preference · "+line),pick,button("Save preference",()=>{
        const item = page.items.find(i=>i.id===pick.value);
        if (!item) return pick.focus();
        const fields = {profile:item.id,version:item.version,revision:page.revision};
        if (selected) fields.previous = selected.request;
        this.write(gen,"select_profile",fields);
      }));
      if (offset) panel.append(button("Previous profiles",()=>this.profiles(panel,gen,offset-5,page.revision)));
      if (page.next_offset) panel.append(button("More profiles",()=>this.profiles(panel,gen,page.next_offset,page.revision)));
    } catch {
      if (this.generation === gen) this.retry("Profile data unavailable. Refresh access.");
    }
  }
}

function validatePage(page,offset) {
  check(integer(page.revision) && Array.isArray(page.items) && page.items.length<=5 &&
    (page.next_offset === null || (page.items.length===5 && page.next_offset===offset+5)));
}
function caption(name) {
  return typeof name==="string" && /^[\p{L}\p{N} ()_·.,+&'!–—-]{1,100}$/u.test(name);
}
function validateJob(job,position) {
  check(uuid(job.id) && integer(job.version) && job.position===position &&
    (position ? job.state==="queued" : ["running","cancelling"].includes(job.state)) &&
    Number.isInteger(job.priority) && Math.abs(job.priority)<=2 &&
    (job.profile===null || caption(job.profile)) && Array.isArray(job.operations) &&
    job.operations.every(op=>["cancel","move"].includes(op)));
}

customElements.define("media-workshop-editor",WorkshopEditor);
customElements.define("media-workshop-card",Workshop);
window.customCards ??= [];
window.customCards.push({type:"media-workshop-card",name:"Media Workshop",
  description:"Transfer instrument and authorized queue controls",preview:true});
