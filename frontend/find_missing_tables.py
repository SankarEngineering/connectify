#!/usr/bin/env python3
"""
Script to find missing tables by comparing review.xml with a provided list.
"""

import xml.etree.ElementTree as ET
import sys

def extract_tables_from_xml(xml_file):
    """Extract all table names from the XML file."""
    try:
        tree = ET.parse(xml_file)
        root = tree.getroot()
        
        tables = []
        for table in root.findall('.//table'):
            table_name = table.get('name')
            if table_name:
                tables.append(table_name)
        
        return tables
    except Exception as e:
        print(f"Error parsing XML file: {e}", file=sys.stderr)
        return []

def main():
    # User provided list of tables
    user_tables = [
        "ADMPRequesterRoleMapping",
        "ADSMACCDetails",
        "ADSMAutoRequests",
        "ADSMBoardMembers",
        "ADSMReqMonitorTask",
        "ADSMReqMonitorTaskSet",
        "ADSMRequesterRole",
        "ADSMRequesterRolePermissions",
        "ADSMRequesters",
        "ADSMRequests",
        "ADSMSchMgmtReportsMapping",
        "ADSMViewColumnWorkFlows",
        "ADSMViewRequestAttributes",
        "ADSMWFTechnicians",
        "ADSMWorkFlowOrderDetails",
        "ADSMWorkflowRule",
        "PolicyBasedWFT",
        "ReqMonitorTaskInputToADSMBoard",
        "ReqMonitorTaskRemovedGUIDMap",
        "WFRequestAssigneeAudit",
        "WFRequestVsTechnicianMapping",
        "WFRuleAssignToData",
        "WFRuleConditionDetails",
        "WFRuleResultDetails",
        "WFRuleTrigger",
        "WFRuleTriggerMap",
        "WFSLAConditionDetails",
        "WFSLAConditionFields",
        "WfAssigningRuleToBusinessRuleMapping",
        "ADSMReqMonitor",
        "ADSMReqMonitorRemovedTask",
        "ReqMonitorTaskCSVImportResult",
        "ADSMRequestWorkflowDetails",
        "ADSMRequestsToReqMonitorMap",
        "ADSMBusinessWorkflowRule",
        "ADSMWorkflowSLA",
        "ReqMonitorTaskInputDetails",
        "ReqMonitorTaskMultiInput",
        "ReqMonitorTaskResultDetails",
        "ReqMonitorTaskResultManagerMapping",
        "WFActionMacroConfiguration",
        "WFAssigneeMacro",
        "WFRequestSLA",
        "WFRequestSLAAudit",
        "WFRuleAssignToGroup",
        "WFRuleAssignToNotificationData",
        "WFRuleOrderDetails",
        "WFSLAAssignee",
        "WFSLAConditionInputDetails",
        "WFSLAConditionMultipleInputs",
        "WFSLAEscalation",
        "WFSLAEscalationActionDetails",
        "WFSLANotification",
        "WFRequestPriorityAudit",
        "WFCVCDataSummary",
        "WFRuleConditionInputDetails",
        "WFRuleConditionMultipleInputs",
        "ReqMonitorTaskFolderResultManagerMapping",
        "WFRequestScheduleMapping",
        "ADSMRequestDetails",
        "ADSMWorkFlowComment",
        "ADSMManualRequests",
        "ADSMRequestActionDetails",
        "ADSMRequestActionInputs",
        "ReqMonitorTaskMultiInputManagerMapping",
        "ManualRaisedToReqMonitorMap",
        "ManualRaisedToRequestMap",
        "ReqMonitorTaskRemovedGUID",
        "ReqMonitorTaskModifiedObjIndex",
        "ReqMonitorTaskRemovedObjDetail",
        "ReqMonitorTaskModifidObjDetail",
        "ReqMonintorTaskTemplateDetails",
        "ADSMACCCertifiers",
        "ADSMACCToEntitlements",
        "ADSMACCEntitlementInputs",
        "ADSMACCRequestStatus",
        "ADSMACCRequestToObjectDetails",
        "ReqMonitorTaskACCObjectIDMap",
        "ReqMonitorTaskACCObjectIDDetails",
        "ReqMonitorTaskACCObjectIDInputs",
        "ADSMACCRequestHistory",
        "ReqMonitorACCIndividualStatus",
        "ReqMonitorTaskACCResults",
        "ReqMonitorACCTaskResultMacroMapping",
        "LoginIDvsPolicyIDMapping",
        "ADSMSchReqActionInputs"
    ]
    
    # Extract tables from XML
    xml_file = "review.xml"
    xml_tables = extract_tables_from_xml(xml_file)
    
    if not xml_tables:
        print("No tables found in XML file or error occurred.")
        return
    
    # Convert to sets for easier comparison
    user_table_set = set(user_tables)
    xml_table_set = set(xml_tables)
    
    # Find tables in XML but not in user's list
    missing_from_list = xml_table_set - user_table_set
    
    # Find tables in user's list but not in XML (for completeness)
    missing_from_xml = user_table_set - xml_table_set
    
    print("=" * 80)
    print("TABLE COMPARISON RESULTS")
    print("=" * 80)
    print(f"\nTotal tables in XML file: {len(xml_tables)}")
    print(f"Total tables in user's list: {len(user_tables)}")
    print(f"Tables in XML but NOT in user's list: {len(missing_from_list)}")
    print(f"Tables in user's list but NOT in XML: {len(missing_from_xml)}")
    
    if missing_from_list:
        print("\n" + "=" * 80)
        print("MISSING TABLES (in XML but not in your list):")
        print("=" * 80)
        for table in sorted(missing_from_list):
            print(f"  - {table}")
    else:
        print("\n✓ All tables from XML are present in your list!")
    
    if missing_from_xml:
        print("\n" + "=" * 80)
        print("TABLES IN YOUR LIST BUT NOT IN XML:")
        print("=" * 80)
        for table in sorted(missing_from_xml):
            print(f"  - {table}")
    
    print("\n" + "=" * 80)
    print("All tables from XML file:")
    print("=" * 80)
    for table in sorted(xml_tables):
        print(f"  - {table}")

if __name__ == "__main__":
    main()

