// The Test Drive Disposition form, from the CMS (Assembly form builder) export of 1 Dec 2026, with the changes of
// 3 Dec 2026 below. To update the form, paste a new export over the object: disposition.js renders whatever it holds,
// its fields, options and conditions included. Nothing else needs to change.
//
// Changes since the 1 Dec export (make the same ones in the CMS form):
// - test_drive_status: removed the options TD Booked, TD Confirmed, Test Drive Done and Show not completed; the
//   Checked-In option now reads "Checked-In and no TD done". Its value stays "Checked-In", the HubSpot deal
//   property's existing option, so HubSpot needs no change.
// - show_not_completed_reason: now a required dropdown, "Reason for no test drive", shown when the status is
//   Checked-In (and no TD done). Six reasons; the HubSpot property is free text, so it takes them as they are.
// - The fields shown only for Test Drive Done (from the completed date to the deposit reasons) are still here but
//   can't show any more, since that status is gone.
const TD_DISPOSITION_FORM = {
  "meta": {
    "generatedAt": "2026-12-01T20:17:17.000Z",
    "formVersion": 1,
    "fieldConditionLogicOperator": "AND",
    "startPageId": "td-disposition"
  },
  "runtime": {
    "branchResolution": "FIRST_MATCH",
    "previousPageStrategy": "VISITED_PATH_STACK",
    "clearHiddenFieldValues": true,
    "submitHiddenFields": false
  },
  "apiSources": [
    {
      "key": "SUBMIT_TD_DISPOSITION",
      "name": "Save test drive disposition",
      "method": "POST",
      "url": "{{PLATFORM_BFF_BASE_URL}}/api/v1/lead-verse/b2c/td-disposition/submit",
      "allowedDomains": [
        "c24-bff-service-stage.qac24svc.dev",
        "gcp-bff-stage.qac24svc.dev",
        "api.cars24.com"
      ],
      "auth": {
        "type": "CONSUMER_TOKEN"
      },
      "headers": {
        "accept": "application/json",
        "content-type": "application/json"
      },
      "trigger": "ON_BUTTON_CLICK",
      "body": {
        "leadId": "{{context_referenceId}}",
        "uuid": "{{context_uuid}}",
        "taskType": "{{context_taskType}}",
        "source": "{{context_source}}",
        "submittedBy": "{{context_userEmail}}",
        "test_drive_status": "{{test_drive_status}}",
        "show_not_completed_reason": "{{show_not_completed_reason}}",
        "test_drive_completed_date": "{{test_drive_completed_date}}",
        "manned_test_drive": "{{manned_test_drive}}",
        "deposit_paid": "{{deposit_paid}}",
        "payment_mode_at_time_of_td": "{{payment_mode_at_time_of_td}}",
        "finance___business_manager": "{{finance___business_manager}}",
        "marketplace___follow_up_disposition": "{{marketplace___follow_up_disposition}}",
        "sales_promise_": "{{sales_promise_}}",
        "notes_to_add_sales_promise": "{{notes_to_add_sales_promise}}",
        "contract_signed_on_ground": "{{contract_signed_on_ground}}",
        "discount_sales": "{{discount_sales}}",
        "dap_sales": "{{dap_sales}}",
        "payment_mode_at_time_of_disposition": "{{payment_mode_at_time_of_disposition}}",
        "tradein_included": "{{tradein_included}}",
        "tradein_valuation_finalised": "{{tradein_valuation_finalised}}",
        "tradein_valuation": "{{tradein_valuation}}",
        "ewvas_sold": "{{ewvas_sold}}",
        "why_did_the_customer_did_not_pay_deposit_": "{{why_did_the_customer_did_not_pay_deposit_}}",
        "car_quality_issue__notes_": "{{car_quality_issue__notes_}}",
        "price_issue_notes": "{{price_issue_notes}}",
        "did_customer_speak_to_finance_manager": "{{did_customer_speak_to_finance_manager}}",
        "name_of_finance_manager": "{{name_of_finance_manager}}",
        "ticket_owner": "{{ticket_owner}}",
        "test_drive_notes": "{{test_drive_notes}}"
      },
      "responseMapping": {
        "itemsPath": "$",
        "labelPath": "status",
        "valuePath": "status"
      },
      "timeoutMs": 30000
    }
  ],
  "pages": [
    {
      "id": "td-disposition",
      "title": "Test Drive Disposition",
      "subtitle": "Record what happened on the test drive. Fields appear based on your answers.",
      "blocks": [
        {
          "id": "block-heading-outcome",
          "kind": "content",
          "contentType": "heading",
          "title": "Test drive outcome",
          "body": ""
        },
        {
          "id": "block-test_drive_status",
          "kind": "field",
          "fieldId": "test_drive_status"
        },
        {
          "id": "block-show_not_completed_reason",
          "kind": "field",
          "fieldId": "show_not_completed_reason"
        },
        {
          "id": "block-test_drive_completed_date",
          "kind": "field",
          "fieldId": "test_drive_completed_date"
        },
        {
          "id": "block-manned_test_drive",
          "kind": "field",
          "fieldId": "manned_test_drive"
        },
        {
          "id": "block-deposit_paid",
          "kind": "field",
          "fieldId": "deposit_paid"
        },
        {
          "id": "block-payment_mode_at_time_of_td",
          "kind": "field",
          "fieldId": "payment_mode_at_time_of_td"
        },
        {
          "id": "block-finance___business_manager",
          "kind": "field",
          "fieldId": "finance___business_manager"
        },
        {
          "id": "block-marketplace___follow_up_disposition",
          "kind": "field",
          "fieldId": "marketplace___follow_up_disposition"
        },
        {
          "id": "block-heading-deposit",
          "kind": "content",
          "contentType": "heading",
          "title": "Deal details",
          "body": ""
        },
        {
          "id": "block-sales_promise_",
          "kind": "field",
          "fieldId": "sales_promise_"
        },
        {
          "id": "block-notes_to_add_sales_promise",
          "kind": "field",
          "fieldId": "notes_to_add_sales_promise"
        },
        {
          "id": "block-contract_signed_on_ground",
          "kind": "field",
          "fieldId": "contract_signed_on_ground"
        },
        {
          "id": "block-discount_sales",
          "kind": "field",
          "fieldId": "discount_sales"
        },
        {
          "id": "block-dap_sales",
          "kind": "field",
          "fieldId": "dap_sales"
        },
        {
          "id": "block-payment_mode_at_time_of_disposition",
          "kind": "field",
          "fieldId": "payment_mode_at_time_of_disposition"
        },
        {
          "id": "block-tradein_included",
          "kind": "field",
          "fieldId": "tradein_included"
        },
        {
          "id": "block-tradein_valuation_finalised",
          "kind": "field",
          "fieldId": "tradein_valuation_finalised"
        },
        {
          "id": "block-tradein_valuation",
          "kind": "field",
          "fieldId": "tradein_valuation"
        },
        {
          "id": "block-ewvas_sold",
          "kind": "field",
          "fieldId": "ewvas_sold"
        },
        {
          "id": "block-why_did_the_customer_did_not_pay_deposit_",
          "kind": "field",
          "fieldId": "why_did_the_customer_did_not_pay_deposit_"
        },
        {
          "id": "block-car_quality_issue__notes_",
          "kind": "field",
          "fieldId": "car_quality_issue__notes_"
        },
        {
          "id": "block-price_issue_notes",
          "kind": "field",
          "fieldId": "price_issue_notes"
        },
        {
          "id": "block-did_customer_speak_to_finance_manager",
          "kind": "field",
          "fieldId": "did_customer_speak_to_finance_manager"
        },
        {
          "id": "block-name_of_finance_manager",
          "kind": "field",
          "fieldId": "name_of_finance_manager"
        },
        {
          "id": "block-heading-agent",
          "kind": "content",
          "contentType": "heading",
          "title": "Sales associate",
          "body": ""
        },
        {
          "id": "block-ticket_owner",
          "kind": "field",
          "fieldId": "ticket_owner"
        },
        {
          "id": "block-test_drive_notes",
          "kind": "field",
          "fieldId": "test_drive_notes"
        }
      ],
      "conditionalBranches": [],
      "defaultNextPageId": null,
      "fields": [
        {
          "id": "test_drive_status",
          "field_key": "test_drive_status",
          "label": "Test Drive Status",
          "type": "select",
          "uiType": "default",
          "placeholder": "Select test drive status",
          "helperText": "",
          "required": true,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [],
            "visible": []
          },
          "errorMessages": {
            "required": "Test Drive Status is required."
          },
          "options": [
            {
              "label": "Checked-In and no TD done",
              "value": "Checked-In"
            },
            {
              "label": "No Show",
              "value": "No Show"
            },
            {
              "label": "Attempting Rebook",
              "value": "Attempting Rebook"
            }
          ]
        },
        {
          "id": "show_not_completed_reason",
          "field_key": "show_not_completed_reason",
          "label": "Reason for no test drive",
          "type": "select",
          "uiType": "default",
          "placeholder": "Select a reason",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-checked-no-td",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Checked-In"
              }
            ],
            "visible": [
              {
                "id": "c-checked-no-td",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Checked-In"
              }
            ]
          },
          "errorMessages": {
            "required": "Reason for no test drive is required."
          },
          "options": [
            {
              "label": "Car not available",
              "value": "Car not available"
            },
            {
              "label": "Car not ready to drive",
              "value": "Car not ready to drive"
            },
            {
              "label": "Price, budget or trade-in",
              "value": "Price, budget or trade-in"
            },
            {
              "label": "Finance (declined or approval pending)",
              "value": "Finance (declined or approval pending)"
            },
            {
              "label": "Didn't like the car",
              "value": "Didn't like the car"
            },
            {
              "label": "Not ready to decide today",
              "value": "Not ready to decide today"
            }
          ]
        },
        {
          "id": "test_drive_completed_date",
          "field_key": "test_drive_completed_date",
          "label": "Test Drive Completed Date",
          "type": "date",
          "uiType": "default",
          "placeholder": "Select date",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              }
            ]
          },
          "errorMessages": {
            "required": "Test Drive Completed Date is required."
          },
          "options": []
        },
        {
          "id": "manned_test_drive",
          "field_key": "manned_test_drive",
          "label": "Manned Test Drive?",
          "type": "radio",
          "uiType": "default",
          "placeholder": "",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              }
            ]
          },
          "errorMessages": {
            "required": "Manned Test Drive? is required."
          },
          "options": [
            {
              "label": "Yes",
              "value": "true"
            },
            {
              "label": "No",
              "value": "false"
            }
          ],
          "variant": "default",
          "layout": "list"
        },
        {
          "id": "deposit_paid",
          "field_key": "deposit_paid",
          "label": "Deposit paid",
          "type": "radio",
          "uiType": "default",
          "placeholder": "",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              }
            ]
          },
          "errorMessages": {
            "required": "Deposit paid is required."
          },
          "options": [
            {
              "label": "Yes",
              "value": "true"
            },
            {
              "label": "No",
              "value": "false"
            }
          ],
          "variant": "default",
          "layout": "list"
        },
        {
          "id": "payment_mode_at_time_of_td",
          "field_key": "payment_mode_at_time_of_td",
          "label": "Payment mode at time of TD",
          "type": "select",
          "uiType": "default",
          "placeholder": "Select payment mode",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-deposit-yes",
                "fieldId": "deposit_paid",
                "operator": "equals",
                "value": "true"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-deposit-yes",
                "fieldId": "deposit_paid",
                "operator": "equals",
                "value": "true"
              }
            ]
          },
          "errorMessages": {
            "required": "Payment mode at time of TD is required."
          },
          "options": [
            {
              "label": "Cash",
              "value": "Cash"
            },
            {
              "label": "BYO",
              "value": "BYO"
            },
            {
              "label": "INHF",
              "value": "INHF"
            }
          ]
        },
        {
          "id": "finance___business_manager",
          "field_key": "finance___business_manager",
          "label": "Finance / Business Manager",
          "type": "text",
          "uiType": "default",
          "placeholder": "Finance / business manager name",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-deposit-yes",
                "fieldId": "deposit_paid",
                "operator": "equals",
                "value": "true"
              }
            ]
          },
          "errorMessages": {},
          "options": []
        },
        {
          "id": "marketplace___follow_up_disposition",
          "field_key": "marketplace___follow_up_disposition",
          "label": "Test Drive Disposition",
          "type": "select",
          "uiType": "default",
          "placeholder": "Select disposition",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              }
            ]
          },
          "errorMessages": {
            "required": "Test Drive Disposition is required."
          },
          "options": [
            {
              "label": "TD done need to follow up for deposit",
              "value": "TD done need to follow up for deposit"
            },
            {
              "label": "TD done, customer needs time to decide",
              "value": "TD done, customer needs time to decide"
            },
            {
              "label": "TD done, non responsive customer",
              "value": "TD done, non responsive customer"
            },
            {
              "label": "Customer wants to negotiate on price",
              "value": "Customer wants to negotiate on price"
            },
            {
              "label": "Deposit paid",
              "value": "Deposit paid"
            },
            {
              "label": "Deposit not paid follow up required",
              "value": "Deposit not paid follow up required"
            }
          ]
        },
        {
          "id": "sales_promise_",
          "field_key": "sales_promise_",
          "label": "Sales Promise?",
          "type": "radio",
          "uiType": "default",
          "placeholder": "",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ]
          },
          "errorMessages": {
            "required": "Sales Promise? is required."
          },
          "options": [
            {
              "label": "Yes",
              "value": "true"
            },
            {
              "label": "No",
              "value": "false"
            }
          ],
          "variant": "default",
          "layout": "list"
        },
        {
          "id": "notes_to_add_sales_promise",
          "field_key": "notes_to_add_sales_promise",
          "label": "Notes to add sales promise",
          "type": "textarea",
          "uiType": "default",
          "placeholder": "What was promised to the customer?",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              },
              {
                "id": "c-promise-yes",
                "fieldId": "sales_promise_",
                "operator": "equals",
                "value": "true"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              },
              {
                "id": "c-promise-yes",
                "fieldId": "sales_promise_",
                "operator": "equals",
                "value": "true"
              }
            ]
          },
          "errorMessages": {
            "required": "Notes to add sales promise is required."
          },
          "options": []
        },
        {
          "id": "contract_signed_on_ground",
          "field_key": "contract_signed_on_ground",
          "label": "Contract signed on ground",
          "type": "radio",
          "uiType": "default",
          "placeholder": "",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ]
          },
          "errorMessages": {
            "required": "Contract signed on ground is required."
          },
          "options": [
            {
              "label": "Yes",
              "value": "Yes"
            },
            {
              "label": "No",
              "value": "No"
            }
          ],
          "variant": "default",
          "layout": "list"
        },
        {
          "id": "discount_sales",
          "field_key": "discount_sales",
          "label": "Discount (Sales)",
          "type": "money",
          "uiType": "default",
          "placeholder": "0",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ]
          },
          "errorMessages": {
            "required": "Discount (Sales) is required."
          },
          "options": [],
          "validation": {
            "min": 0
          }
        },
        {
          "id": "dap_sales",
          "field_key": "dap_sales",
          "label": "DAP (Sales)",
          "type": "money",
          "uiType": "default",
          "placeholder": "0",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ]
          },
          "errorMessages": {
            "required": "DAP (Sales) is required."
          },
          "options": [],
          "validation": {
            "min": 0
          }
        },
        {
          "id": "payment_mode_at_time_of_disposition",
          "field_key": "payment_mode_at_time_of_disposition",
          "label": "Payment mode at time of Disposition",
          "type": "select",
          "uiType": "default",
          "placeholder": "Select payment mode",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ]
          },
          "errorMessages": {
            "required": "Payment mode at time of Disposition is required."
          },
          "options": [
            {
              "label": "Cash",
              "value": "Cash"
            },
            {
              "label": "BYO",
              "value": "BYO"
            },
            {
              "label": "INHF",
              "value": "INHF"
            },
            {
              "label": "Novated Lease",
              "value": "Novated Lease"
            }
          ]
        },
        {
          "id": "tradein_included",
          "field_key": "tradein_included",
          "label": "Trade-in included",
          "type": "radio",
          "uiType": "default",
          "placeholder": "",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ]
          },
          "errorMessages": {
            "required": "Trade-in included is required."
          },
          "options": [
            {
              "label": "Yes",
              "value": "Yes"
            },
            {
              "label": "No",
              "value": "No"
            }
          ],
          "variant": "default",
          "layout": "list"
        },
        {
          "id": "tradein_valuation_finalised",
          "field_key": "tradein_valuation_finalised",
          "label": "Trade-in valuation finalised?",
          "type": "radio",
          "uiType": "default",
          "placeholder": "",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              },
              {
                "id": "c-trade-yes",
                "fieldId": "tradein_included",
                "operator": "equals",
                "value": "Yes"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              },
              {
                "id": "c-trade-yes",
                "fieldId": "tradein_included",
                "operator": "equals",
                "value": "Yes"
              }
            ]
          },
          "errorMessages": {
            "required": "Trade-in valuation finalised? is required."
          },
          "options": [
            {
              "label": "Yes",
              "value": "Yes"
            },
            {
              "label": "No",
              "value": "No"
            }
          ],
          "variant": "default",
          "layout": "list"
        },
        {
          "id": "tradein_valuation",
          "field_key": "tradein_valuation",
          "label": "Trade-in valuation",
          "type": "money",
          "uiType": "default",
          "placeholder": "0",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              },
              {
                "id": "c-trade-yes",
                "fieldId": "tradein_included",
                "operator": "equals",
                "value": "Yes"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              },
              {
                "id": "c-trade-yes",
                "fieldId": "tradein_included",
                "operator": "equals",
                "value": "Yes"
              }
            ]
          },
          "errorMessages": {
            "required": "Trade-in valuation is required."
          },
          "options": [],
          "validation": {
            "min": 0
          }
        },
        {
          "id": "ewvas_sold",
          "field_key": "ewvas_sold",
          "label": "EW/VAS Sold?",
          "type": "radio",
          "uiType": "default",
          "placeholder": "",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-paid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit paid"
              }
            ]
          },
          "errorMessages": {
            "required": "EW/VAS Sold? is required."
          },
          "options": [
            {
              "label": "Yes",
              "value": "true"
            },
            {
              "label": "No",
              "value": "false"
            }
          ],
          "variant": "default",
          "layout": "list"
        },
        {
          "id": "why_did_the_customer_did_not_pay_deposit_",
          "field_key": "why_did_the_customer_did_not_pay_deposit_",
          "label": "Why did the customer not pay deposit?",
          "type": "checkbox",
          "uiType": "default",
          "placeholder": "",
          "helperText": "Select all that apply",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-notpaid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit not paid follow up required"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-notpaid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit not paid follow up required"
              }
            ]
          },
          "errorMessages": {
            "required": "Why did the customer not pay deposit? is required."
          },
          "options": [
            {
              "label": "Finance declined",
              "value": "Finance declined"
            },
            {
              "label": "Needs time to decide, follow up required",
              "value": "Needs time to decide, follow up required"
            },
            {
              "label": "Car got reserved before test drive",
              "value": "Car got reserved before test drive"
            },
            {
              "label": "Issue with the car quality",
              "value": "Issue with the car quality"
            },
            {
              "label": "Issue with price",
              "value": "Issue with price"
            },
            {
              "label": "Not happy with trade-in",
              "value": "Not happy with trade-in"
            },
            {
              "label": "Finance First",
              "value": "Finance First"
            }
          ]
        },
        {
          "id": "car_quality_issue__notes_",
          "field_key": "car_quality_issue__notes_",
          "label": "Car Quality Issue (notes)",
          "type": "textarea",
          "uiType": "default",
          "placeholder": "Describe the car quality issue",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-notpaid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit not paid follow up required"
              },
              {
                "id": "c-why-quality",
                "fieldId": "why_did_the_customer_did_not_pay_deposit_",
                "operator": "contains",
                "value": "Issue with the car quality"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-notpaid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit not paid follow up required"
              },
              {
                "id": "c-why-quality",
                "fieldId": "why_did_the_customer_did_not_pay_deposit_",
                "operator": "contains",
                "value": "Issue with the car quality"
              }
            ]
          },
          "errorMessages": {
            "required": "Car Quality Issue (notes) is required."
          },
          "options": []
        },
        {
          "id": "price_issue_notes",
          "field_key": "price_issue_notes",
          "label": "Price Issue Notes",
          "type": "textarea",
          "uiType": "default",
          "placeholder": "Describe the price issue",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-notpaid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit not paid follow up required"
              },
              {
                "id": "c-why-price",
                "fieldId": "why_did_the_customer_did_not_pay_deposit_",
                "operator": "contains",
                "value": "Issue with price"
              }
            ],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-notpaid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit not paid follow up required"
              },
              {
                "id": "c-why-price",
                "fieldId": "why_did_the_customer_did_not_pay_deposit_",
                "operator": "contains",
                "value": "Issue with price"
              }
            ]
          },
          "errorMessages": {
            "required": "Price Issue Notes is required."
          },
          "options": []
        },
        {
          "id": "did_customer_speak_to_finance_manager",
          "field_key": "did_customer_speak_to_finance_manager",
          "label": "Did Customer speak to Finance Manager?",
          "type": "radio",
          "uiType": "default",
          "placeholder": "",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-notpaid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit not paid follow up required"
              },
              {
                "id": "c-why-finance",
                "fieldId": "why_did_the_customer_did_not_pay_deposit_",
                "operator": "contains",
                "value": "Finance First"
              }
            ]
          },
          "errorMessages": {},
          "options": [
            {
              "label": "Yes",
              "value": "Yes"
            },
            {
              "label": "No",
              "value": "No"
            }
          ],
          "variant": "default",
          "layout": "list"
        },
        {
          "id": "name_of_finance_manager",
          "field_key": "name_of_finance_manager",
          "label": "Name of finance manager",
          "type": "text",
          "uiType": "default",
          "placeholder": "Finance manager name",
          "helperText": "",
          "required": false,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [],
            "visible": [
              {
                "id": "c-done",
                "fieldId": "test_drive_status",
                "operator": "equals",
                "value": "Test Drive Done"
              },
              {
                "id": "c-disp-notpaid",
                "fieldId": "marketplace___follow_up_disposition",
                "operator": "equals",
                "value": "Deposit not paid follow up required"
              },
              {
                "id": "c-why-finance",
                "fieldId": "why_did_the_customer_did_not_pay_deposit_",
                "operator": "contains",
                "value": "Finance First"
              },
              {
                "id": "c-spoke-yes",
                "fieldId": "did_customer_speak_to_finance_manager",
                "operator": "equals",
                "value": "Yes"
              }
            ]
          },
          "errorMessages": {},
          "options": []
        },
        {
          "id": "ticket_owner",
          "field_key": "ticket_owner",
          "label": "Sales Associate",
          "type": "email",
          "uiType": "default",
          "placeholder": "Sales associate email",
          "helperText": "Agent who conducted the test drive",
          "required": true,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [],
            "visible": []
          },
          "errorMessages": {
            "required": "Sales Associate is required."
          },
          "options": []
        },
        {
          "id": "test_drive_notes",
          "field_key": "test_drive_notes",
          "label": "Test Drive Notes",
          "type": "textarea",
          "uiType": "default",
          "placeholder": "Notes from the test drive",
          "helperText": "",
          "required": true,
          "dataSource": "static",
          "apiSourceId": null,
          "apiVariableBindings": {},
          "conditions": {
            "disabled": [],
            "required": [],
            "visible": []
          },
          "errorMessages": {
            "required": "Test Drive Notes is required."
          },
          "options": []
        }
      ],
      "navigation": {
        "next": {
          "action": "CUSTOM_API",
          "apiSourceId": "SUBMIT_TD_DISPOSITION",
          "apiVariableBindings": {
            "test_drive_status": "test_drive_status",
            "show_not_completed_reason": "show_not_completed_reason",
            "test_drive_completed_date": "test_drive_completed_date",
            "manned_test_drive": "manned_test_drive",
            "deposit_paid": "deposit_paid",
            "payment_mode_at_time_of_td": "payment_mode_at_time_of_td",
            "finance___business_manager": "finance___business_manager",
            "marketplace___follow_up_disposition": "marketplace___follow_up_disposition",
            "sales_promise_": "sales_promise_",
            "notes_to_add_sales_promise": "notes_to_add_sales_promise",
            "contract_signed_on_ground": "contract_signed_on_ground",
            "discount_sales": "discount_sales",
            "dap_sales": "dap_sales",
            "payment_mode_at_time_of_disposition": "payment_mode_at_time_of_disposition",
            "tradein_included": "tradein_included",
            "tradein_valuation_finalised": "tradein_valuation_finalised",
            "tradein_valuation": "tradein_valuation",
            "ewvas_sold": "ewvas_sold",
            "why_did_the_customer_did_not_pay_deposit_": "why_did_the_customer_did_not_pay_deposit_",
            "car_quality_issue__notes_": "car_quality_issue__notes_",
            "price_issue_notes": "price_issue_notes",
            "did_customer_speak_to_finance_manager": "did_customer_speak_to_finance_manager",
            "name_of_finance_manager": "name_of_finance_manager",
            "ticket_owner": "ticket_owner",
            "test_drive_notes": "test_drive_notes"
          },
          "disableWhileLoading": true,
          "failureBehavior": "BLOCK",
          "successBehavior": "SUBMIT_FORM",
          "text": "Save disposition",
          "type": "submit"
        }
      }
    }
  ]
};
