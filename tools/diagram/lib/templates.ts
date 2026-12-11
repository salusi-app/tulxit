export interface Template { id: string; name: string; code: string }

export const DEFAULT_CODE = `@startuml
title Contoh: login
actor User
participant "Web App" as Web
participant API
database DB

User -> Web : Buka halaman login
Web -> API ++ : POST /login
API -> DB : SELECT user
DB --> API : user
alt kredensial valid
  API --> Web : 200 + token
else tidak valid
  API --> Web : 401
end
deactivate API
Web --> User : Tampilkan hasil
@enduml`;

export const TEMPLATES: Template[] = [
  { id: 'login', name: 'Login dengan alt', code: DEFAULT_CODE },
  { id: 'rest', name: 'REST call', code: `@startuml
title REST call dengan retry
autonumber
participant Client
participant Gateway
participant Service

Client -> Gateway ++ : GET /orders/42
Gateway -> Service ++ : GET /orders/42
loop maksimal 3 kali
  Service -> Service : baca dari cache
  note right of Service : cache miss
end
Service --> Gateway -- : 200 {order}
Gateway --> Client -- : 200 {order}
@enduml` },
  { id: 'oauth', name: 'OAuth 2.0 (authorization code)', code: `@startuml
title OAuth 2.0 authorization code
actor User
participant "Client App" as App
participant "Auth Server" as Auth
participant "Resource API" as API

User -> App : Klik "Masuk dengan ..."
App -> Auth : GET /authorize?response_type=code
Auth -> User : Halaman login dan persetujuan
User -> Auth : Setuju
Auth --> App : redirect dengan code
App -> Auth ++ : POST /token (code)
Auth --> App -- : access_token
App -> API ++ : GET /me (Bearer token)
API --> App -- : profil
App --> User : Masuk berhasil
@enduml` },
  { id: 'kafka', name: 'Event Kafka', code: `@startuml
title Event order dibuat
participant "Order Service" as Order
queue "Kafka\\norder.created" as Kafka
participant "Payment Service" as Pay
participant "Notif Service" as Notif

Order ->> Kafka : publish OrderCreated
par
  Kafka ->> Pay : consume
  Pay -> Pay : buat tagihan
also
  Kafka ->> Notif : consume
  Notif -> Notif : kirim email
end
note over Pay, Notif : Consumer berjalan paralel
@enduml` },
  { id: 'microservice', name: 'Alur microservice', code: `@startuml
title Checkout
actor Pembeli
participant Web
participant Order
participant Stok
participant Bayar
database DB

Pembeli -> Web : Checkout
Web -> Order ++ : buat order
Order -> Stok ++ : reservasi stok
alt stok cukup
  Stok --> Order -- : OK
  Order -> Bayar ++ : tagih
  Bayar --> Order -- : lunas
  Order -> DB : simpan
  Order --> Web -- : order dibuat
else stok habis
  Stok --> Order : habis
  Order --> Web : gagal
end
== Selesai ==
Web --> Pembeli : hasil
@enduml` },
  { id: 'warna', name: 'Warna per komponen', code: `@startuml\ntitle Warna per komponen\nactor User #fde68a\nparticipant "Web App" as Web #bfdbfe\ndatabase DB #bbf7d0\n\nUser -[#2563eb]> Web : Kirim form\nWeb -[#dc2626]-> User : Error\nalt #fef3c7 data valid\n  Web -> DB : simpan\nend\nnote over Web, DB #fecaca : Komponen bisa diberi warna sendiri\n@enduml` },
];
