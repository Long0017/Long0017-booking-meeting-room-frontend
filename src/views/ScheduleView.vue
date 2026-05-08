<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import { ElMessage } from 'element-plus'
import { getBookings, createBooking, cancelBooking, getRooms } from '@/api/bookings'
import logoUrl from '@/assets/image/icon.png'

dayjs.extend(utc)
dayjs.extend(timezone)

const TZ            = 'Asia/Bangkok'
const SLOT_HEIGHT   = 44
const DAY_START     = 8
const DAY_END       = 18
const SLOTS_PER_DAY = (DAY_END - DAY_START) * 2

const laoDayNames   = ['ອາທິດ', 'ຈັນ', 'ອັງຄານ', 'ພຸດ', 'ພະຫັດ', 'ສຸກ', 'ເສົາ']
const laoMonthNames = ['ມັງກອນ','ກຸມພາ','ມີນາ','ເມສາ','ພຶດສະພາ','ມິຖຸນາ','ກໍລະກົດ','ສິງຫາ','ກັນຍາ','ຕຸລາ','ພະຈິກ','ທັນວາ']

const departments = [
  'ພະແນກໄອທີ', 'ພະແນກການຕະຫຼາດ', 'ພະແນກສູນບັດ', 'ພະແນກກວດສອບພາຍໃນ',
  'ພະແນກບັນຊີ', 'ພະແນກສິນເຊື່ອ', 'ພະແນກນິຕິກຳ', 'ພະແນກຄຸ້ມຄອງ',
  'ພະແນກບຸກຄະລາກອນ', 'ພະແນກບໍລິຫານຄວາມສ່ຽງ', 'ອື່ນໆ',
]

// ── Responsive ───────────────────────────────────────────────────
const isMobile = ref(window.innerWidth < 768)
function onResize() { isMobile.value = window.innerWidth < 768 }

// ── Week ─────────────────────────────────────────────────────────
const today     = dayjs().tz(TZ)
const weekStart = ref(today.startOf('week').add(1, 'day'))

const weekDays = computed(() =>
  Array.from({ length: 7 }, (_, i) => weekStart.value.add(i, 'day'))
)
const weekLabel = computed(() => {
  const s = weekStart.value, e = s.add(6, 'day')
  return `${s.format('D')} ${laoMonthNames[s.month()]} – ${e.format('D')} ${laoMonthNames[e.month()]} ${e.year()}`
})
function prevWeek() { weekStart.value = weekStart.value.subtract(7, 'day') }
function nextWeek() { weekStart.value = weekStart.value.add(7, 'day') }
function goToday()  { weekStart.value = today.startOf('week').add(1, 'day') }
function isToday(d)   { return d.isSame(today, 'day') }
function isWeekend(d) { return d.day() === 0 || d.day() === 6 }

// ── Mobile day selection ──────────────────────────────────────────
const selectedDayIdx = ref(0)
function initSelectedDay() {
  const idx = weekDays.value.findIndex(d => isToday(d))
  selectedDayIdx.value = idx >= 0 ? idx : 0
}

const visibleDays = computed(() =>
  isMobile.value ? [weekDays.value[selectedDayIdx.value]] : weekDays.value
)

// ── Current time indicator ────────────────────────────────────────
const nowPosition = ref(null)
function updateNow() {
  const now  = dayjs().tz(TZ)
  const mins = (now.hour() - DAY_START) * 60 + now.minute()
  nowPosition.value = (mins >= 0 && mins <= (DAY_END - DAY_START) * 60)
    ? (mins / 30) * SLOT_HEIGHT : null
}
let nowTimer = null

// ── Bookings ──────────────────────────────────────────────────────
const bookings = ref([])
const loading  = ref(false)

async function loadBookings() {
  loading.value = true
  try {
    bookings.value = await getBookings({
      from: weekStart.value.format('YYYY-MM-DD'),
      to:   weekStart.value.add(6, 'day').format('YYYY-MM-DD'),
    })
  } catch {
    ElMessage.error('ບໍ່ສາມາດໂຫລດຂໍ້ມູນໄດ້')
  } finally {
    loading.value = false
  }
}
function getDayBookings(day) {
  return bookings.value.filter(b => dayjs(b.start_time).tz(TZ).isSame(day, 'day'))
}
const weekBookingCount = computed(() => bookings.value.length)

// ── Timeline helpers ──────────────────────────────────────────────
const timeLabels = computed(() =>
  Array.from({ length: SLOTS_PER_DAY + 1 }, (_, i) => {
    const mins = DAY_START * 60 + i * 30
    const h = Math.floor(mins / 60), m = mins % 60
    return { text: `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`, top: i * SLOT_HEIGHT, isHour: m === 0 }
  })
)
const timeOptions = computed(() => timeLabels.value.map(l => l.text))

function getBookingTop(b)    { const s = dayjs(b.start_time).tz(TZ); return ((s.hour()-DAY_START)*60+s.minute())/30*SLOT_HEIGHT }
function getBookingHeight(b) { return dayjs(b.end_time).diff(dayjs(b.start_time),'minute')/30*SLOT_HEIGHT }
function slotDayjs(day, idx) { const m=DAY_START*60+idx*30; return day.hour(Math.floor(m/60)).minute(m%60).second(0).millisecond(0) }
function isPastSlot(day, idx)   { return slotDayjs(day, idx).isBefore(dayjs().tz(TZ)) }
function isSlotBooked(day, idx) {
  const s=slotDayjs(day,idx), e=s.add(30,'minute')
  return getDayBookings(day).some(b => dayjs(b.start_time).tz(TZ).isBefore(e) && dayjs(b.end_time).tz(TZ).isAfter(s))
}
function fmt(dt)     { return dayjs(dt).tz(TZ).format('HH:mm') }
function fmtDate(dt) { const d=dayjs(dt).tz(TZ); return `${d.format('D')} ${laoMonthNames[d.month()]} ${d.year()}` }

// ── Booking form ──────────────────────────────────────────────────
const showForm   = ref(false)
const formRef    = ref(null)
const submitting = ref(false)
const emptyForm  = () => ({ employee_id:'', department:'', title:'', date:today.format('YYYY-MM-DD'), start_time:'09:00', end_time:'10:00', attendees_count:1, phone:'', notes:'', cancel_code:'' })
const form = ref(emptyForm())

const rules = {
  employee_id:  [{ required:true, message:'ກະລຸນາໃສ່ລະຫັດພະນັກງານ',  trigger:'blur'   }],
  department:   [{ required:true, message:'ກະລຸນາເລືອກພະແນກ/ຝ່າຍ',    trigger:'change' }],
  title:        [{ required:true, message:'ກະລຸນາໃສ່ຊື່ກອງປະຊຸມ',      trigger:'blur'   }],
  date:         [{ required:true, message:'ກະລຸນາເລືອກວັນທີ',           trigger:'change' }],
  start_time:   [{ required:true, message:'ກະລຸນາເລືອກເວລາເລີ່ມ',      trigger:'change' }],
  end_time:     [{ required:true, message:'ກະລຸນາເລືອກເວລາສິ້ນສຸດ',    trigger:'change' }],
  cancel_code:  [
    { required:true, message:'ກະລຸນາໃສ່ລະຫັດຢືນຢັນ', trigger:'blur' },
    { min:4, message:'ລະຫັດຢືນຢັນຕ້ອງມີຢ່າງໜ້ອຍ 4 ຕົວ', trigger:'blur' },
  ],
}

function openNewBooking() { form.value = emptyForm(); showForm.value = true }
function handleSlotClick(day, idx) {
  if (isPastSlot(day,idx) || isSlotBooked(day,idx)) return
  const st = slotDayjs(day,idx)
  form.value = { ...emptyForm(), date:day.format('YYYY-MM-DD'), start_time:st.format('HH:mm'), end_time:st.add(1,'hour').format('HH:mm') }
  showForm.value = true
}
async function submitForm() {
  try { await formRef.value.validate() } catch { return }
  const f = form.value
  const s = dayjs.tz(`${f.date} ${f.start_time}`, TZ)
  const e = dayjs.tz(`${f.date} ${f.end_time}`, TZ)
  if (!e.isAfter(s)) { ElMessage.error('ເວລາສິ້ນສຸດຕ້ອງຫຼາຍກວ່າເວລາເລີ່ມຕົ້ນ'); return }
  submitting.value = true
  try {
    await createBooking({ room_id:1, employee_id:f.employee_id, department:f.department, title:f.title, start_time:s.toISOString(), end_time:e.toISOString(), attendees_count:f.attendees_count, phone:f.phone, notes:f.notes, cancel_code:f.cancel_code })
    ElMessage.success('ຈອງຫ້ອງປະຊຸມສໍາເລັດ!')
    showForm.value = false
    await loadBookings()
  } catch (err) {
    ElMessage.error(err.response?.data?.error || 'ເກີດຂໍ້ຜິດພາດ')
  } finally { submitting.value = false }
}

// ── Booking detail / cancel ───────────────────────────────────────
const showDetail  = ref(false)
const selected    = ref(null)
const cancelCode = ref('')
const cancelling  = ref(false)
function openDetail(b) { selected.value=b; cancelCode.value=''; showDetail.value=true }
async function submitCancel() {
  if (!cancelCode.value.trim()) { ElMessage.error('ກະລຸນາໃສ່ລະຫັດຢືນຢັນ'); return }
  cancelling.value = true
  try {
    await cancelBooking(selected.value.id, cancelCode.value.trim())
    ElMessage.success('ຍົກເລີກການຈອງສໍາເລັດ')
    showDetail.value = false
    await loadBookings()
  } catch (err) {
    ElMessage.error(err.response?.data?.error || 'ເກີດຂໍ້ຜິດພາດ')
  } finally { cancelling.value = false }
}

// ── Room info ─────────────────────────────────────────────────────
const room = ref(null)
async function loadRoom() {
  try { const rooms = await getRooms(); room.value = rooms[0] ?? null } catch {}
}

// ── Lifecycle ─────────────────────────────────────────────────────
onMounted(() => {
  window.addEventListener('resize', onResize)
  initSelectedDay()
  updateNow()
  nowTimer = setInterval(updateNow, 60_000)
  loadRoom()
  loadBookings()
})
onUnmounted(() => {
  clearInterval(nowTimer)
  window.removeEventListener('resize', onResize)
})
watch(weekStart, () => { initSelectedDay(); loadBookings() })
</script>

<template>
  <div class="min-h-screen bg-slate-100">

    <!-- ══════════════ HEADER ══════════════ -->
    <header class="relative overflow-hidden shadow-2xl"
            style="background: linear-gradient(135deg, #043D8D 0%, #234E87 45%, #1a5fa0 100%)">
      <div class="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/5 blur-3xl pointer-events-none"></div>
      <div class="absolute -bottom-12 -left-8 w-48 h-48 rounded-full bg-blue-400/10 blur-3xl pointer-events-none"></div>

      <div class="relative px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3">
        <!-- Left: logo + title -->
        <div class="flex items-center gap-3 min-w-0">
          <div class="relative flex-shrink-0">
            <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-full ring-2 ring-white/30 ring-offset-2 ring-offset-transparent shadow-xl overflow-hidden bg-white/10">
              <img :src="logoUrl" alt="JDB Bank" class="w-full h-full object-cover" />
            </div>
            <div class="absolute -bottom-0.5 -right-0.5 w-3 h-3 sm:w-3.5 sm:h-3.5 bg-emerald-400 rounded-full border-2 border-[#1e3a5f] shadow-sm"></div>
          </div>
          <div class="min-w-0">
            <h1 class="text-sm sm:text-[18px] font-bold text-white leading-tight tracking-wide truncate">
              ລະບົບຈອງຫ້ອງປະຊຸມ JDB Bank
            </h1>
            <div class="hidden sm:flex items-center gap-2 mt-1">
              <span class="text-xs text-blue-200/80">{{ room?.name ?? 'ຫ້ອງປະຊຸມໃຫຍ່' }}</span>
              <template v-if="room?.location">
                <span class="text-blue-400/60">·</span>
                <span class="text-xs text-blue-200/80">{{ room.location }}</span>
              </template>
              <template v-if="room?.capacity">
                <span class="text-blue-400/60">·</span>
                <span class="text-xs text-blue-200/80">ຮອງຮັບ {{ room.capacity }} ທ່ານ</span>
              </template>
            </div>
            <!-- Mobile: compact room info -->
            <div class="sm:hidden text-[11px] text-blue-200/70 mt-0.5">
              {{ room?.name ?? 'ຫ້ອງປະຊຸມໃຫຍ່' }}
              <span v-if="room?.location"> · {{ room.location }}</span>
            </div>
          </div>
        </div>

        <!-- Right: stats + book button -->
        <div class="flex items-center gap-2 sm:gap-4 flex-shrink-0">
          <div class="hidden md:flex items-center gap-3 bg-white/10 rounded-xl px-5 py-2.5 backdrop-blur-sm border border-white/10">
            <div class="text-center">
              <div class="text-2xl font-black text-white leading-none">{{ weekBookingCount }}</div>
              <div class="text-[13px] text-blue-200 mt-1 font-medium">ການຈອງ</div>
              <div class="text-[12px] text-blue-300/70">ອາທິດນີ້</div>
            </div>
          </div>
          <button @click="openNewBooking"
                  class="flex items-center gap-1.5 bg-white font-bold rounded-xl shadow-lg
                         hover:shadow-2xl hover:bg-blue-50 transition-all duration-200 active:scale-95
                         border border-white/50 text-sm px-3 py-2 sm:px-5 sm:py-2.5"
                  :class="isMobile ? 'text-blue-600' : 'text-jdb-800'">
            <el-icon class="text-blue-600 text-base"><Plus /></el-icon>
            <span class="hidden sm:inline">ຈອງຫ້ອງປະຊຸມ</span>
            <span class="sm:hidden text-[13px]">ຈອງ</span>
          </button>
        </div>
      </div>
    </header>

    <!-- ══════════════ WEEK NAV ══════════════ -->
    <div class="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
      <!-- Top row: prev/today/next + week label + legend -->
      <div class="px-4 sm:px-5 py-2 flex items-center gap-3">
        <div class="flex items-center rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-white">
          <button @click="prevWeek"
                  class="px-3 py-2 hover:bg-slate-50 text-slate-500 hover:text-slate-700 transition-colors border-r border-slate-200">
            <el-icon class="text-sm"><ArrowLeft /></el-icon>
          </button>
          <button @click="goToday"
                  class="px-3 sm:px-4 py-2 text-sm font-semibold text-slate-600 hover:text-blue-600 hover:bg-blue-50/50 transition-colors">
            ມື້ນີ້
          </button>
          <button @click="nextWeek"
                  class="px-3 py-2 hover:bg-slate-50 text-slate-500 hover:text-slate-700 transition-colors border-l border-slate-200">
            <el-icon class="text-sm"><ArrowRight /></el-icon>
          </button>
        </div>

        <h2 class="flex-1 text-xs sm:text-sm font-semibold text-slate-700 truncate">{{ weekLabel }}</h2>

        <div class="hidden sm:flex items-center gap-4 text-xs text-slate-500">
          <span class="flex items-center gap-1.5">
            <span class="w-3 h-3 rounded-md bg-blue-50 border border-blue-200"></span>ຫວ່າງ
          </span>
          <span class="flex items-center gap-1.5">
            <span class="w-3 h-3 rounded-md bg-gradient-to-b from-blue-500 to-blue-700"></span>ມີການຈອງ
          </span>
          <span class="flex items-center gap-1.5">
            <span class="w-3 h-3 rounded-md bg-slate-200"></span>ຜ່ານແລ້ວ
          </span>
        </div>
      </div>

      <!-- Mobile day strip -->
      <div class="md:hidden overflow-x-auto border-t border-slate-100"
           style="-webkit-overflow-scrolling:touch; scrollbar-width:none">
        <div class="flex px-3 pb-2 pt-1.5 gap-1 min-w-max">
          <button v-for="(day, i) in weekDays" :key="i"
                  @click="selectedDayIdx = i"
                  class="flex flex-col items-center px-3 py-1.5 rounded-xl transition-all min-w-[46px] relative"
                  :class="[
                    selectedDayIdx === i
                      ? 'bg-blue-600 shadow-md shadow-blue-200'
                      : isToday(day) && selectedDayIdx !== i
                        ? 'bg-blue-50 border border-blue-200'
                        : 'hover:bg-slate-50',
                  ]">
            <span class="text-[11px] font-semibold leading-none"
                  :class="selectedDayIdx === i ? 'text-blue-200' : isToday(day) ? 'text-blue-500' : 'text-slate-400'">
              {{ laoDayNames[day.day()] }}
            </span>
            <span class="text-lg font-black leading-tight"
                  :class="selectedDayIdx === i ? 'text-white' : isToday(day) ? 'text-blue-600' : isWeekend(day) ? 'text-amber-600' : 'text-slate-700'">
              {{ day.format('D') }}
            </span>
            <!-- booking dot -->
            <span class="w-1.5 h-1.5 rounded-full mt-0.5"
                  :class="getDayBookings(day).length > 0
                    ? (selectedDayIdx === i ? 'bg-blue-200' : 'bg-blue-500')
                    : 'bg-transparent'">
            </span>
          </button>
        </div>
      </div>
    </div>

    <!-- ══════════════ SCHEDULE GRID ══════════════ -->
    <div class="p-2 sm:p-4 lg:p-5" v-loading="loading">
      <div class="bg-white rounded-2xl shadow-xl border border-slate-200/60 overflow-hidden">
        <div :class="isMobile ? '' : 'overflow-x-auto'">
          <div class="flex" :style="isMobile ? {} : {minWidth:'920px'}">

            <!-- Time column -->
            <div class="flex-shrink-0 bg-slate-50 border-r-2 border-slate-100 sticky left-0 z-10"
                 :class="isMobile ? 'w-[52px]' : 'w-[60px]'">
              <div class="h-[60px] sm:h-[68px] border-b-2 border-slate-100 bg-slate-50"></div>
              <div class="time-axis">
                <div v-for="lbl in timeLabels" :key="'tick-'+lbl.text"
                     v-show="lbl.isHour"
                     class="time-tick text-xs text-slate-400 font-medium select-none"
                     :style="{top: lbl.top+'px'}">
                  {{ lbl.text }}
                </div>
                <div v-for="(lbl,i) in timeLabels" :key="'tline-'+i"
                     class="grid-line"
                     :class="lbl.isHour ? 'bg-slate-200' : 'bg-transparent'"
                     :style="{top: lbl.top+'px'}">
                </div>
              </div>
            </div>

            <!-- Day columns -->
            <div v-for="day in visibleDays" :key="day.format('YYYY-MM-DD')"
                 class="flex-1 border-r border-slate-100 last:border-r-0"
                 :class="isMobile ? '' : 'min-w-[130px]'">

              <!-- Day header -->
              <div class="flex flex-col items-center justify-center border-b-2 select-none transition-colors"
                   :class="{
                     'h-[60px] sm:h-[68px]': true,
                     'bg-blue-50 border-blue-200': isToday(day),
                     'bg-amber-50/60 border-slate-100': isWeekend(day) && !isToday(day),
                     'bg-white border-slate-100': !isToday(day) && !isWeekend(day),
                   }">
                <!-- Desktop: show all 3 lines; Mobile: single row (hidden since day strip already shows it) -->
                <span class="hidden md:block text-xs font-bold tracking-widest uppercase"
                      :class="isToday(day) ? 'text-blue-400' : isWeekend(day) ? 'text-amber-500/70' : 'text-slate-400'">
                  {{ laoDayNames[day.day()] }}
                </span>
                <span class="text-xl sm:text-[22px] font-black leading-tight"
                      :class="isToday(day) ? 'text-blue-600' : isWeekend(day) ? 'text-amber-600' : 'text-slate-700'">
                  {{ day.format('D') }}
                </span>
                <span class="text-xs font-medium"
                      :class="isToday(day) ? 'text-blue-300' : 'text-slate-400'">
                  {{ laoMonthNames[day.month()] }}
                </span>
              </div>

              <!-- Timeline body -->
              <div class="day-body relative"
                   :class="isWeekend(day) ? 'bg-amber-50/15' : 'bg-white'">

                <!-- Grid lines -->
                <div v-for="(lbl,i) in timeLabels" :key="'gl-'+i"
                     class="grid-line"
                     :class="lbl.isHour ? 'bg-slate-100' : 'bg-slate-50/60'"
                     :style="{top: lbl.top+'px'}">
                </div>

                <!-- Current time line -->
                <div v-if="isToday(day) && nowPosition !== null"
                     class="now-line pointer-events-none z-10"
                     :style="{top: nowPosition+'px'}">
                  <div class="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1 w-2.5 h-2.5 rounded-full bg-red-500 shadow shadow-red-300"></div>
                  <div class="h-px bg-red-400/80 ml-1.5" style="width:calc(100% - 6px)"></div>
                </div>

                <!-- Clickable slots -->
                <div v-for="idx in SLOTS_PER_DAY" :key="'cs-'+idx"
                     class="click-slot group"
                     :class="[
                       !isPastSlot(day,idx-1) && !isSlotBooked(day,idx-1)
                         ? 'cursor-pointer hover:bg-blue-50/70 active:bg-blue-100/70'
                         : 'cursor-default',
                     ]"
                     :style="{top:(idx-1)*SLOT_HEIGHT+'px', height:SLOT_HEIGHT+'px'}"
                     @click="handleSlotClick(day, idx-1)">
                  <div v-if="isPastSlot(day,idx-1)"
                       class="absolute inset-0 opacity-50 pointer-events-none"
                       style="background:repeating-linear-gradient(45deg,transparent,transparent 5px,#f8fafc 5px,#f8fafc 7px)">
                  </div>
                  <span v-if="!isPastSlot(day,idx-1) && !isSlotBooked(day,idx-1)"
                        class="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-500
                               opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none hidden sm:block">
                    + ຈອງ
                  </span>
                </div>

                <!-- Booking blocks -->
                <div v-for="b in getDayBookings(day)" :key="b.id"
                     class="bk-block rounded-xl overflow-hidden cursor-pointer z-[2]
                            shadow-md hover:shadow-xl transition-all duration-200 hover:-translate-y-px active:scale-[0.98]"
                     :style="{
                       top: getBookingTop(b)+'px',
                       height: Math.max(getBookingHeight(b), SLOT_HEIGHT)+'px',
                     }"
                     @click.stop="openDetail(b)">
                  <div class="absolute inset-0 bg-gradient-to-b from-blue-500 to-blue-700"></div>
                  <div class="absolute inset-0 bg-gradient-to-br from-white/15 to-transparent pointer-events-none"></div>
                  <div class="absolute left-0 top-0 bottom-0 w-1 bg-blue-300/60 rounded-l-xl"></div>
                  <div class="relative h-full flex flex-col justify-between p-2 pl-2.5">
                    <div class="overflow-hidden">
                      <div class="text-white text-[11px] font-bold leading-tight line-clamp-2">{{ b.title }}</div>
                      <div class="text-blue-100/90 text-[11px] mt-0.5 truncate">{{ b.department }}</div>
                    </div>
                    <div>
                      <div class="text-blue-200/90 text-[11px] font-medium" style="font-family:ui-sans-serif,system-ui,sans-serif">
                        {{ fmt(b.start_time) }} – {{ fmt(b.end_time) }}
                      </div>
                      <div class="text-blue-300/70 text-[10px]" style="font-family:ui-sans-serif,system-ui,sans-serif">
                        {{ b.employee_id }}
                      </div>
                    </div>
                  </div>
                </div>

              </div><!-- /day-body -->
            </div><!-- /day-col -->

          </div>
        </div>
      </div>

      <p class="text-center text-xs text-slate-400 mt-3 hidden sm:block">
        ຄລິກທີ່ຊ່ອງຫວ່າງ ເພື່ອຈອງຫ້ອງ · ຄລິກການຈອງ ເພື່ອເບິ່ງລາຍລະອຽດ
      </p>
    </div>

    <!-- ══════════════ BOOKING FORM DIALOG ══════════════ -->
    <el-dialog v-model="showForm" title="ຈອງຫ້ອງປະຊຸມ"
               :width="isMobile ? '95%' : '500px'"
               :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules"
               :label-position="isMobile ? 'top' : 'left'"
               :label-width="isMobile ? '' : '145px'">
        <el-form-item label="ລະຫັດພະນັກງານ" prop="employee_id">
          <el-input v-model="form.employee_id" placeholder="ຕົວຢ່າງ 0999" clearable />
        </el-form-item>
        <el-form-item label="ຈາກພາກສ່ວນ" prop="department">
          <el-select v-model="form.department" placeholder="ເລືອກ ຫຼື ພິມ"
                     filterable allow-create style="width:100%">
            <el-option v-for="d in departments" :key="d" :label="d" :value="d" />
          </el-select>
        </el-form-item>
        <el-form-item label="ຊື່ກອງປະຊຸມ" prop="title">
          <el-input v-model="form.title" placeholder="ຕົວຢ່າງ ກອງປະຊຸມປະຈໍາເດືອນ" clearable />
        </el-form-item>
        <el-form-item label="ວັນທີ" prop="date">
          <el-date-picker v-model="form.date" type="date" format="DD/MM/YYYY"
                          value-format="YYYY-MM-DD" style="width:100%" />
        </el-form-item>
        <div :class="isMobile ? '' : 'flex gap-4'">
          <el-form-item label="ເວລາເລີ່ມ" prop="start_time" :class="isMobile ? '' : 'flex-1'">
            <el-select v-model="form.start_time" style="width:100%">
              <el-option v-for="t in timeOptions" :key="t" :label="t" :value="t" />
            </el-select>
          </el-form-item>
          <el-form-item label="ເວລາສິ້ນສຸດ" prop="end_time" :class="isMobile ? '' : 'flex-1'">
            <el-select v-model="form.end_time" style="width:100%">
              <el-option v-for="t in timeOptions" :key="t" :label="t" :value="t" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item label="ຈໍານວນຜູ້ເຂົ້າຮ່ວມ">
          <div class="flex items-center gap-2">
            <el-input-number v-model="form.attendees_count" :min="1" :max="20" />
            <span class="text-slate-500 text-sm">ທ່ານ</span>
          </div>
        </el-form-item>
        <el-form-item label="ເບີໂທຕິດຕໍ່">
          <el-input v-model="form.phone" placeholder="ຕົວຢ່າງ 020 xxxx xxxx (ບໍ່ບັງຄັບ)" clearable />
        </el-form-item>
        <el-form-item label="ໝາຍເຫດ">
          <el-input v-model="form.notes" type="textarea" :rows="2"
                    placeholder="ຕົວຢ່າງ ຕ້ອງການໂປຣເຈັກເຕີ (ບໍ່ບັງຄັບ)" />
        </el-form-item>
        <el-divider />
        <el-form-item label="ລະຫັດຢືນຢັນ" prop="cancel_code">
          <el-input v-model="form.cancel_code" placeholder="ຕັ້ງລະຫັດ 4-8 ຕົວ ສຳລັບຍົກເລີກ"
                    maxlength="8" show-word-limit clearable />
          <div class="text-xs text-slate-400 mt-1">ຈຳລະຫັດນີ້ໄວ້ — ຕ້ອງໃຊ້ເມື່ອຍົກເລີກການຈອງ</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="flex justify-end gap-3">
          <el-button @click="showForm = false" class="!rounded-xl !px-5">ຍົກເລີກ</el-button>
          <el-button type="primary" :loading="submitting" @click="submitForm"
                     class="!rounded-xl !px-6 !font-bold">
            ຢືນຢັນການຈອງ
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- ══════════════ BOOKING DETAIL DIALOG ══════════════ -->
    <el-dialog v-model="showDetail" title="ລາຍລະອຽດການຈອງ"
               :width="isMobile ? '95%' : '440px'">
      <template v-if="selected">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="ຊື່ກອງປະຊຸມ">{{ selected.title }}</el-descriptions-item>
          <el-descriptions-item label="ຈາກພາກສ່ວນ">{{ selected.department }}</el-descriptions-item>
          <el-descriptions-item label="ລະຫັດພະນັກງານ">{{ selected.employee_id }}</el-descriptions-item>
          <el-descriptions-item label="ວັນທີ">{{ fmtDate(selected.start_time) }}</el-descriptions-item>
          <el-descriptions-item label="ເວລາ">
            <span class="font-semibold text-blue-600">{{ fmt(selected.start_time) }}</span>
            <span class="mx-1 text-slate-400">–</span>
            <span class="font-semibold text-blue-600">{{ fmt(selected.end_time) }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="ຈໍານວນ">{{ selected.attendees_count }} ທ່ານ</el-descriptions-item>
          <el-descriptions-item v-if="selected.phone" label="ເບີໂທຕິດຕໍ່">
            <a :href="`tel:${selected.phone}`" class="text-blue-600 font-medium">{{ selected.phone }}</a>
          </el-descriptions-item>
          <el-descriptions-item v-if="selected.notes" label="ໝາຍເຫດ">{{ selected.notes }}</el-descriptions-item>
        </el-descriptions>

        <div class="mt-5 p-4 bg-red-50 rounded-xl border border-red-100">
          <p class="text-xs font-semibold text-red-600 mb-3 flex items-center gap-1.5">
            <el-icon class="text-red-500"><Warning /></el-icon>
            ຍົກເລີກການຈອງ — ໃສ່ລະຫັດຢືນຢັນທີ່ຕັ້ງໄວ້ຕອນຈອງ
          </p>
          <div class="flex gap-2">
            <el-input v-model="cancelCode" placeholder="ລະຫັດຢືນຢັນ" class="flex-1" clearable />
            <el-button type="danger" :loading="cancelling" @click="submitCancel"
                       class="!rounded-xl !font-bold !px-4">
              ຍົກເລີກ
            </el-button>
          </div>
        </div>
      </template>
    </el-dialog>

  </div>
</template>

<style scoped>
.time-axis  { position: relative; height: 880px; }
.day-body   { height: 880px; }
.time-tick  { position: absolute; right: 6px; transform: translateY(-50%); white-space: nowrap; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif !important; }
.grid-line  { position: absolute; left: 0; right: 0; height: 1px; }
.now-line   { position: absolute; left: 0; right: 0; height: 1px; display: flex; align-items: center; }
.click-slot { position: absolute; left: 0; right: 0; overflow: hidden; }
.bk-block   { position: absolute; left: 3px; right: 3px; }
</style>
