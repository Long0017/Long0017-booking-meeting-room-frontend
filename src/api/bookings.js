import api from './index.js'

export function getBookings(params) {
  return api.get('/bookings', { params }).then(r => r.data)
}

export function createBooking(data) {
  return api.post('/bookings', data).then(r => r.data)
}

export function cancelBooking(id, employeeId) {
  return api.put(`/bookings/${id}/cancel`, { employee_id: employeeId }).then(r => r.data)
}

export function getRooms() {
  return api.get('/rooms').then(r => r.data)
}
