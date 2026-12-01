import { DesignClassMapping, SpecProject } from '../types/spec';
import { createEmptyDataTable } from './dataModel';

export function createUid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function createEmptyDesignMapping(linkedReqUid: string, defaultModule = ''): DesignClassMapping {
  return {
    uid: createUid('des'),
    linkedReqUid,
    moduleName: defaultModule,
    className: '',
    layer: 'Service',
    responsibility: '',
    attributes: '',
    methods: '',
    dependencies: '',
    status: 'Planned',
    notes: '',
  };
}

export function createEmptyProject(): SpecProject {
  const moduleUid = createUid('srm');
  const firstReqUid = createUid('req');
  return {
    overview: {
      projectName: '未命名軟體專案',
      version: '1.0.0',
      author: '',
      updatedAt: new Date().toISOString().slice(0, 10),
      status: 'Draft',
      purpose: '',
      scope: '',
      intendedAudience: '系統架構師、後端/前端開發工程師、QA 測試工程師',
      definitionsAndAcronyms: '',
      productPerspective: '',
      userClasses: '',
      operatingEnvironment: '',
      constraintsAndInterfaces: '',
      assumptionsAndDependencies: '',
    },
    srsModules: [
      {
        uid: moduleUid,
        moduleId: 'GEN',
        name: '一般需求',
        description: '',
        order: 1,
        nextSeq: 2,
      },
    ],
    requirements: [
      {
        uid: firstReqUid,
        moduleUid,
        reqId: 'GEN-001',
        retiredReqIds: '',
        category: 'Functional',
        priority: 'Must',
        title: '',
        description: '系統應',
        acceptanceCriteria: '',
        testCaseIds: 'TC-001',
      },
    ],
    designs: [],
    sdsNotes: {
      architectureSummary: '',
      dataModelSql: '',
      dataTables: [createEmptyDataTable()],
      errorHandlingStrategy: '',
    },
  };
}

export function createSampleProject(): SpecProject {
  const ordUid = 'srm_sample_ord';
  const payUid = 'srm_sample_pay';
  const audUid = 'srm_sample_aud';
  const req1Uid = 'req_sample_001';
  const req2Uid = 'req_sample_002';
  const req3Uid = 'req_sample_003';
  const req4Uid = 'req_sample_004';

  return {
    overview: {
      projectName: '電商訂單履約與金流核心服務 (OrderPay Core)',
      version: '1.2.0',
      author: 'Platform Engineering Team',
      updatedAt: new Date().toISOString().slice(0, 10),
      status: 'In Review',
      purpose: '定義電商訂單建立、庫存預扣與第三方金流請款之功能與非功能需求，作為前後端開發、資料庫設計及 QA 驗收之基準文件（依據 ISO/IEC/IEEE 29148）。',
      scope: '涵蓋結帳送出訂單、分布式庫存鎖定、金流 Webhook 驗簽與狀態機轉換；不包含物流配送追蹤與會員點數系統。',
      intendedAudience: '後端開發工程師\n系統架構師\nQA 自動化測試工程師\n技術產品經理',
      definitionsAndAcronyms: 'SRS: Software Requirements Specification（軟體需求規格書）\nSDS: Software Design Specification（軟體設計規格書）\nRTM: Requirements Traceability Matrix（需求追蹤矩陣）\n需求模組: SRS 的功能分群。轄下需求編號為「模組代碼-流水號」\n設計模組: SDS 的技術架構分組，可與需求模組不同名\nIdempotency Key: 請求冪等性鍵值',
      productPerspective: '本服務為微服務架構中之核心交易域，透過 REST API 與前端結帳頁介接，並以非同步事件佇列與倉儲庫存服務同步。',
      userClasses: '一般消費者（透過 Web/App 發起結帳）\n系統排程與金流閘道（透過 Webhook 回調交易結果）\n客服維運人員（查詢異常訂單狀態）',
      operatingEnvironment: 'Node.js 22 LTS / TypeScript 5.x\nPostgreSQL 16\nRedis 7\nKubernetes (GCP GKE)',
      constraintsAndInterfaces: '需符合 PCI-DSS 交易安全規範，禁止儲存完整信用卡號\n外部金流介接統一使用 HTTPS TLS 1.3 與 HMAC-SHA256 簽章驗證',
      assumptionsAndDependencies: '假設上游庫存微服務支援兩階段保留 (Reserve/Release)\n高度依賴第三方金流閘道 SLA >= 99.95%',
    },
    srsModules: [
      {
        uid: ordUid,
        moduleId: 'ORD',
        name: '訂單履約',
        description: '結帳建單、庫存預扣，以及建單路徑的效能要求。',
        order: 1,
        nextSeq: 3,
      },
      {
        uid: payUid,
        moduleId: 'PAY',
        name: '金流介接',
        description: '金流回呼驗簽，以及訂單付款狀態的轉換。',
        order: 2,
        nextSeq: 2,
      },
      {
        uid: audUid,
        moduleId: 'AUD',
        name: '交易稽核',
        description: '訂單狀態變更的不可竄改紀錄。',
        order: 3,
        nextSeq: 2,
      },
    ],
    requirements: [
      {
        uid: req1Uid,
        moduleUid: ordUid,
        reqId: 'ORD-001',
        retiredReqIds: '',
        category: 'Functional',
        priority: 'Must',
        title: '冪等性訂單建立與庫存預扣',
        description: '系統應於使用者送出結帳請求時，依據請求標頭之 Idempotency-Key 防止重複建單，並於單一交易流程中向庫存服務請求預扣商品數量。',
        acceptanceCriteria: '相同 Idempotency-Key 在 24 小時內重送應回傳原訂單編號，不重複扣款\n任一商品庫存不足時，系統應回傳 HTTP 409 Conflict 並釋放已預扣品項',
        testCaseIds: 'TC-ORD-01\nTC-ORD-02',
      },
      {
        uid: req2Uid,
        moduleUid: payUid,
        reqId: 'PAY-001',
        retiredReqIds: '',
        category: 'Interface',
        priority: 'Must',
        title: '第三方金流 Webhook 驗簽與狀態更新',
        description: '系統應提供公開 Webhook 端點接收金流商付款結果回調，驗證 HMAC-SHA256 簽章後，將訂單由 PENDING_PAYMENT 轉移為 PAID 或 PAYMENT_FAILED。',
        acceptanceCriteria: '簽章無效或時間戳記超過 5 分鐘應拒絕處理並回傳 HTTP 401\n狀態更新需保證只允許合法的有限狀態機轉換',
        testCaseIds: 'TC-PAY-01\nTC-PAY-02',
      },
      {
        uid: req3Uid,
        moduleUid: ordUid,
        reqId: 'ORD-002',
        retiredReqIds: '',
        category: 'Non-Functional',
        priority: 'Should',
        title: '結帳建單 API P99 回應延遲',
        description: '在每秒 500 筆併發結帳請求負載下，系統建單 API 之 P99 回應時間應小於 350ms，且錯誤率低於 0.1%。',
        acceptanceCriteria: '透過 k6 壓測腳本模擬 500 RPS 持續 10 分鐘，P99 <= 350ms\n無資料庫連線池耗盡或 Deadlock 發生',
        testCaseIds: 'TC-PERF-01',
      },
      {
        uid: req4Uid,
        moduleUid: audUid,
        reqId: 'AUD-001',
        retiredReqIds: '',
        category: 'Data',
        priority: 'Must',
        title: '訂單交易稽核日誌留存',
        description: '系統應完整記錄每筆訂單狀態變更前後之快照、操作者與 Correlation ID，且資料須不可竄改並保存至少 7 年。',
        acceptanceCriteria: '每次訂單狀態異動均需寫入 order_audit_logs 表\n稽核紀錄僅允許 INSERT，資料庫層級禁止 UPDATE/DELETE',
        testCaseIds: 'TC-DATA-01',
      },
    ],
    designs: [
      {
        uid: 'des_sample_001',
        linkedReqUid: req1Uid,
        moduleName: 'OrderModule',
        className: 'OrderController',
        layer: 'Controller',
        responsibility: '接收結帳 REST API 請求，萃取 Idempotency-Key 並委派給 OrderApplicationService 執行建單。',
        attributes: '- orderService: OrderApplicationService\n- idempotencyGuard: IdempotencyMiddleware',
        methods: '+ createOrder(req: CreateOrderDto, idempotencyKey: string): Promise<OrderResponseDto>',
        dependencies: 'OrderApplicationService\nIdempotencyMiddleware',
        status: 'Implemented',
        notes: '缺少 Idempotency-Key 時回傳 400 Bad Request',
      },
      {
        uid: 'des_sample_002',
        linkedReqUid: req1Uid,
        moduleName: 'OrderModule',
        className: 'OrderApplicationService',
        layer: 'Service',
        responsibility: '協調庫存預扣 (InventoryClient)、訂單實體建立與持久化寫入，失敗時觸發補償釋放。',
        attributes: '- orderRepo: OrderRepository\n- inventoryClient: InventoryGateway\n- auditLogger: OrderAuditLogger',
        methods: '+ placeOrder(cmd: PlaceOrderCommand): Promise<Order>\n- compensateInventory(reservationId: string): Promise<void>',
        dependencies: 'OrderRepository\nInventoryGateway\nOrderAuditLogger',
        status: 'Implemented',
        notes: '採用 Saga 補償模式避免跨微服務分散式鎖死結',
      },
      {
        uid: 'des_sample_003',
        linkedReqUid: req2Uid,
        moduleName: 'PaymentModule',
        className: 'PaymentWebhookHandler',
        layer: 'Service',
        responsibility: '驗證外部金流 Webhook HMAC 簽章與時效性，並呼叫訂單狀態機執行狀態轉換。',
        attributes: '- webhookSecret: string\n- orderRepo: OrderRepository\n- stateMachine: OrderStateMachine',
        methods: '+ handleCallback(rawBody: Buffer, signature: string): Promise<void>\n- verifySignature(payload: Buffer, sig: string, timestamp: number): boolean',
        dependencies: 'OrderRepository\nOrderStateMachine',
        status: 'In Progress',
        notes: '需使用 rawBody 進行 HMAC 計算，不可使用反序列化後的 JSON',
      },
      {
        uid: 'des_sample_004',
        linkedReqUid: req3Uid,
        moduleName: 'InfrastructureModule',
        className: 'IdempotencyMiddleware',
        layer: 'Middleware',
        responsibility: '利用 Redis SET NX 實作低延遲冪等性鎖定與回應快取，降低重複請求對 PostgreSQL 之負載。',
        attributes: '- redisClient: Redis\n- ttlSeconds: number',
        methods: '+ acquireOrReturnCached(key: string): Promise<CachedResponse | null>\n+ storeResult(key: string, response: unknown): Promise<void>',
        dependencies: 'Redis',
        status: 'Implemented',
        notes: 'Redis 連線超時設定為 50ms，避免拖慢主請求鏈路',
      },
      {
        uid: 'des_sample_005',
        linkedReqUid: req4Uid,
        moduleName: 'AuditModule',
        className: 'OrderAuditLogger',
        layer: 'Repository',
        responsibility: '在同一個 DB Transaction 中寫入 append-only 的訂單狀態變更稽核軌跡。',
        attributes: '- dbPool: Pool',
        methods: '+ appendTransitionLog(orderId: string, from: OrderStatus, to: OrderStatus, traceId: string): Promise<void>',
        dependencies: 'PostgreSQL',
        status: 'Planned',
        notes: 'PostgreSQL 角色權限僅授予 INSERT 與 SELECT，撤銷 UPDATE/DELETE',
      },
    ],
    sdsNotes: {
      architectureSummary: '採用 Modular Monolith / 領域分層架構（Controller -> Application Service -> Domain/StateMachine -> Repository），各模組透過明確介面溝通，並以 Redis 承擔高併發冪等性檢查。',
      dataModelSql: '',
      dataTables: [
        {
          uid: 'tbl_sample_orders',
          tableName: 'orders',
          purpose: '保存結帳訂單主檔：冪等鍵、訂購人、金額與訂單狀態，供建單與狀態機查詢。',
          columns: [
            'id UUID PRIMARY KEY',
            'idempotency_key VARCHAR(128) UNIQUE NOT NULL',
            'user_id UUID NOT NULL',
            'total_amount BIGINT NOT NULL',
            'status VARCHAR(32) NOT NULL',
            'created_at TIMESTAMPTZ DEFAULT NOW()',
          ].join('\n'),
        },
        {
          uid: 'tbl_sample_audit',
          tableName: 'order_audit_logs',
          purpose: '訂單狀態變更的 append-only 稽核軌跡，只允許新增，供稽核與追蹤 correlation id。',
          columns: [
            'id BIGSERIAL PRIMARY KEY',
            'order_id UUID NOT NULL REFERENCES orders(id)',
            'from_status VARCHAR(32)',
            'to_status VARCHAR(32) NOT NULL',
            'correlation_id VARCHAR(64) NOT NULL',
            'logged_at TIMESTAMPTZ DEFAULT NOW()',
          ].join('\n'),
        },
      ],
      errorHandlingStrategy: '所有領域錯誤繼承 DomainException（包含 errorCode、httpStatus、correlationId），於全域 ExceptionFilter 統一轉換為 RFC 7807 Problem Details 格式回傳。',
    },
  };
}
