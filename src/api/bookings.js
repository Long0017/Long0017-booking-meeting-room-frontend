import api from './index.js'

export function getBookings(params) {
  return api.get('/bookings', { params }).then(r => r.data)
}

export function createBooking(data) {
  return api.post('/bookings', data).then(r => r.data)
}

export function cancelBooking(id, cancelCode) {
  return api.put(`/bookings/${id}/cancel`, { cancel_code: cancelCode }).then(r => r.data)
}

export function getRooms() {
  return api.get('/rooms').then(r => r.data)
}
