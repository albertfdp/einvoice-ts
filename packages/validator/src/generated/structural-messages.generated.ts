// AUTO-GENERATED from OpenPEPPOL/peppol-bis-invoice-3@c4277579a9a73398e92e098405a6dd8c6e3f4a6d (3.0.22) by scripts/codegen/generate-rule-index.ts — do not edit.
// Source: rules/sch/CEN-EN16931-UBL.sch (Schematron version 1.3.16), rules/sch/PEPPOL-EN16931-UBL.sch.
// Licence: rule text from CEN-EN16931-UBL.sch (CEN/TC 434, EUPL-1.2) and PEPPOL-EN16931-UBL.sch (OpenPeppol AISBL); see NOTICE.

import type { SpecRule } from './spec-messages.generated';

/**
 * Every `UBL-CR`, `UBL-SR` and `UBL-DT` rule id the parser reports from its structural tables
 * (see `@einvoice-ts/parser`); the bespoke ones the validator implements are `SpecRuleId`.
 */
export type StructuralRuleId =
  | 'UBL-CR-001'
  | 'UBL-CR-002'
  | 'UBL-CR-003'
  | 'UBL-CR-004'
  | 'UBL-CR-005'
  | 'UBL-CR-006'
  | 'UBL-CR-007'
  | 'UBL-CR-008'
  | 'UBL-CR-009'
  | 'UBL-CR-010'
  | 'UBL-CR-011'
  | 'UBL-CR-012'
  | 'UBL-CR-013'
  | 'UBL-CR-014'
  | 'UBL-CR-015'
  | 'UBL-CR-016'
  | 'UBL-CR-017'
  | 'UBL-CR-018'
  | 'UBL-CR-019'
  | 'UBL-CR-020'
  | 'UBL-CR-021'
  | 'UBL-CR-022'
  | 'UBL-CR-023'
  | 'UBL-CR-024'
  | 'UBL-CR-025'
  | 'UBL-CR-026'
  | 'UBL-CR-027'
  | 'UBL-CR-028'
  | 'UBL-CR-029'
  | 'UBL-CR-030'
  | 'UBL-CR-031'
  | 'UBL-CR-032'
  | 'UBL-CR-033'
  | 'UBL-CR-034'
  | 'UBL-CR-035'
  | 'UBL-CR-036'
  | 'UBL-CR-037'
  | 'UBL-CR-038'
  | 'UBL-CR-039'
  | 'UBL-CR-040'
  | 'UBL-CR-041'
  | 'UBL-CR-042'
  | 'UBL-CR-043'
  | 'UBL-CR-044'
  | 'UBL-CR-045'
  | 'UBL-CR-046'
  | 'UBL-CR-047'
  | 'UBL-CR-048'
  | 'UBL-CR-049'
  | 'UBL-CR-050'
  | 'UBL-CR-051'
  | 'UBL-CR-052'
  | 'UBL-CR-053'
  | 'UBL-CR-054'
  | 'UBL-CR-055'
  | 'UBL-CR-056'
  | 'UBL-CR-057'
  | 'UBL-CR-058'
  | 'UBL-CR-059'
  | 'UBL-CR-060'
  | 'UBL-CR-061'
  | 'UBL-CR-062'
  | 'UBL-CR-063'
  | 'UBL-CR-064'
  | 'UBL-CR-065'
  | 'UBL-CR-066'
  | 'UBL-CR-067'
  | 'UBL-CR-068'
  | 'UBL-CR-069'
  | 'UBL-CR-070'
  | 'UBL-CR-071'
  | 'UBL-CR-072'
  | 'UBL-CR-073'
  | 'UBL-CR-074'
  | 'UBL-CR-075'
  | 'UBL-CR-076'
  | 'UBL-CR-077'
  | 'UBL-CR-078'
  | 'UBL-CR-079'
  | 'UBL-CR-080'
  | 'UBL-CR-081'
  | 'UBL-CR-082'
  | 'UBL-CR-083'
  | 'UBL-CR-084'
  | 'UBL-CR-085'
  | 'UBL-CR-086'
  | 'UBL-CR-087'
  | 'UBL-CR-088'
  | 'UBL-CR-089'
  | 'UBL-CR-090'
  | 'UBL-CR-091'
  | 'UBL-CR-092'
  | 'UBL-CR-093'
  | 'UBL-CR-094'
  | 'UBL-CR-095'
  | 'UBL-CR-096'
  | 'UBL-CR-097'
  | 'UBL-CR-098'
  | 'UBL-CR-099'
  | 'UBL-CR-100'
  | 'UBL-CR-101'
  | 'UBL-CR-102'
  | 'UBL-CR-103'
  | 'UBL-CR-104'
  | 'UBL-CR-105'
  | 'UBL-CR-106'
  | 'UBL-CR-107'
  | 'UBL-CR-108'
  | 'UBL-CR-109'
  | 'UBL-CR-110'
  | 'UBL-CR-111'
  | 'UBL-CR-112'
  | 'UBL-CR-113'
  | 'UBL-CR-114'
  | 'UBL-CR-115'
  | 'UBL-CR-116'
  | 'UBL-CR-117'
  | 'UBL-CR-118'
  | 'UBL-CR-119'
  | 'UBL-CR-121'
  | 'UBL-CR-122'
  | 'UBL-CR-123'
  | 'UBL-CR-124'
  | 'UBL-CR-125'
  | 'UBL-CR-126'
  | 'UBL-CR-127'
  | 'UBL-CR-128'
  | 'UBL-CR-129'
  | 'UBL-CR-130'
  | 'UBL-CR-131'
  | 'UBL-CR-132'
  | 'UBL-CR-133'
  | 'UBL-CR-134'
  | 'UBL-CR-135'
  | 'UBL-CR-136'
  | 'UBL-CR-137'
  | 'UBL-CR-138'
  | 'UBL-CR-139'
  | 'UBL-CR-140'
  | 'UBL-CR-141'
  | 'UBL-CR-142'
  | 'UBL-CR-143'
  | 'UBL-CR-144'
  | 'UBL-CR-145'
  | 'UBL-CR-146'
  | 'UBL-CR-147'
  | 'UBL-CR-148'
  | 'UBL-CR-149'
  | 'UBL-CR-150'
  | 'UBL-CR-151'
  | 'UBL-CR-152'
  | 'UBL-CR-153'
  | 'UBL-CR-154'
  | 'UBL-CR-155'
  | 'UBL-CR-156'
  | 'UBL-CR-157'
  | 'UBL-CR-158'
  | 'UBL-CR-159'
  | 'UBL-CR-160'
  | 'UBL-CR-161'
  | 'UBL-CR-162'
  | 'UBL-CR-163'
  | 'UBL-CR-164'
  | 'UBL-CR-165'
  | 'UBL-CR-166'
  | 'UBL-CR-167'
  | 'UBL-CR-168'
  | 'UBL-CR-169'
  | 'UBL-CR-170'
  | 'UBL-CR-171'
  | 'UBL-CR-172'
  | 'UBL-CR-173'
  | 'UBL-CR-174'
  | 'UBL-CR-175'
  | 'UBL-CR-176'
  | 'UBL-CR-177'
  | 'UBL-CR-178'
  | 'UBL-CR-179'
  | 'UBL-CR-180'
  | 'UBL-CR-181'
  | 'UBL-CR-182'
  | 'UBL-CR-183'
  | 'UBL-CR-184'
  | 'UBL-CR-185'
  | 'UBL-CR-186'
  | 'UBL-CR-187'
  | 'UBL-CR-188'
  | 'UBL-CR-189'
  | 'UBL-CR-190'
  | 'UBL-CR-191'
  | 'UBL-CR-192'
  | 'UBL-CR-193'
  | 'UBL-CR-194'
  | 'UBL-CR-195'
  | 'UBL-CR-196'
  | 'UBL-CR-197'
  | 'UBL-CR-198'
  | 'UBL-CR-199'
  | 'UBL-CR-200'
  | 'UBL-CR-201'
  | 'UBL-CR-202'
  | 'UBL-CR-203'
  | 'UBL-CR-204'
  | 'UBL-CR-205'
  | 'UBL-CR-206'
  | 'UBL-CR-207'
  | 'UBL-CR-208'
  | 'UBL-CR-209'
  | 'UBL-CR-210'
  | 'UBL-CR-211'
  | 'UBL-CR-212'
  | 'UBL-CR-213'
  | 'UBL-CR-214'
  | 'UBL-CR-215'
  | 'UBL-CR-216'
  | 'UBL-CR-217'
  | 'UBL-CR-218'
  | 'UBL-CR-219'
  | 'UBL-CR-220'
  | 'UBL-CR-221'
  | 'UBL-CR-222'
  | 'UBL-CR-223'
  | 'UBL-CR-224'
  | 'UBL-CR-225'
  | 'UBL-CR-226'
  | 'UBL-CR-227'
  | 'UBL-CR-228'
  | 'UBL-CR-229'
  | 'UBL-CR-230'
  | 'UBL-CR-231'
  | 'UBL-CR-232'
  | 'UBL-CR-233'
  | 'UBL-CR-234'
  | 'UBL-CR-235'
  | 'UBL-CR-236'
  | 'UBL-CR-237'
  | 'UBL-CR-238'
  | 'UBL-CR-239'
  | 'UBL-CR-240'
  | 'UBL-CR-241'
  | 'UBL-CR-242'
  | 'UBL-CR-243'
  | 'UBL-CR-244'
  | 'UBL-CR-245'
  | 'UBL-CR-246'
  | 'UBL-CR-247'
  | 'UBL-CR-248'
  | 'UBL-CR-249'
  | 'UBL-CR-250'
  | 'UBL-CR-251'
  | 'UBL-CR-252'
  | 'UBL-CR-253'
  | 'UBL-CR-254'
  | 'UBL-CR-255'
  | 'UBL-CR-256'
  | 'UBL-CR-257'
  | 'UBL-CR-258'
  | 'UBL-CR-259'
  | 'UBL-CR-260'
  | 'UBL-CR-261'
  | 'UBL-CR-262'
  | 'UBL-CR-263'
  | 'UBL-CR-264'
  | 'UBL-CR-265'
  | 'UBL-CR-266'
  | 'UBL-CR-267'
  | 'UBL-CR-268'
  | 'UBL-CR-269'
  | 'UBL-CR-270'
  | 'UBL-CR-271'
  | 'UBL-CR-272'
  | 'UBL-CR-273'
  | 'UBL-CR-274'
  | 'UBL-CR-275'
  | 'UBL-CR-276'
  | 'UBL-CR-277'
  | 'UBL-CR-278'
  | 'UBL-CR-279'
  | 'UBL-CR-280'
  | 'UBL-CR-281'
  | 'UBL-CR-282'
  | 'UBL-CR-283'
  | 'UBL-CR-284'
  | 'UBL-CR-285'
  | 'UBL-CR-286'
  | 'UBL-CR-287'
  | 'UBL-CR-288'
  | 'UBL-CR-289'
  | 'UBL-CR-290'
  | 'UBL-CR-291'
  | 'UBL-CR-292'
  | 'UBL-CR-293'
  | 'UBL-CR-294'
  | 'UBL-CR-295'
  | 'UBL-CR-296'
  | 'UBL-CR-297'
  | 'UBL-CR-298'
  | 'UBL-CR-299'
  | 'UBL-CR-300'
  | 'UBL-CR-301'
  | 'UBL-CR-302'
  | 'UBL-CR-303'
  | 'UBL-CR-304'
  | 'UBL-CR-305'
  | 'UBL-CR-306'
  | 'UBL-CR-307'
  | 'UBL-CR-308'
  | 'UBL-CR-309'
  | 'UBL-CR-310'
  | 'UBL-CR-311'
  | 'UBL-CR-312'
  | 'UBL-CR-313'
  | 'UBL-CR-314'
  | 'UBL-CR-315'
  | 'UBL-CR-316'
  | 'UBL-CR-317'
  | 'UBL-CR-318'
  | 'UBL-CR-319'
  | 'UBL-CR-320'
  | 'UBL-CR-321'
  | 'UBL-CR-322'
  | 'UBL-CR-323'
  | 'UBL-CR-324'
  | 'UBL-CR-325'
  | 'UBL-CR-326'
  | 'UBL-CR-327'
  | 'UBL-CR-328'
  | 'UBL-CR-329'
  | 'UBL-CR-330'
  | 'UBL-CR-331'
  | 'UBL-CR-332'
  | 'UBL-CR-333'
  | 'UBL-CR-334'
  | 'UBL-CR-335'
  | 'UBL-CR-336'
  | 'UBL-CR-337'
  | 'UBL-CR-338'
  | 'UBL-CR-339'
  | 'UBL-CR-340'
  | 'UBL-CR-341'
  | 'UBL-CR-342'
  | 'UBL-CR-343'
  | 'UBL-CR-344'
  | 'UBL-CR-345'
  | 'UBL-CR-346'
  | 'UBL-CR-347'
  | 'UBL-CR-348'
  | 'UBL-CR-349'
  | 'UBL-CR-350'
  | 'UBL-CR-351'
  | 'UBL-CR-352'
  | 'UBL-CR-353'
  | 'UBL-CR-354'
  | 'UBL-CR-355'
  | 'UBL-CR-356'
  | 'UBL-CR-357'
  | 'UBL-CR-358'
  | 'UBL-CR-359'
  | 'UBL-CR-360'
  | 'UBL-CR-361'
  | 'UBL-CR-362'
  | 'UBL-CR-363'
  | 'UBL-CR-364'
  | 'UBL-CR-365'
  | 'UBL-CR-366'
  | 'UBL-CR-367'
  | 'UBL-CR-368'
  | 'UBL-CR-369'
  | 'UBL-CR-370'
  | 'UBL-CR-371'
  | 'UBL-CR-372'
  | 'UBL-CR-373'
  | 'UBL-CR-374'
  | 'UBL-CR-375'
  | 'UBL-CR-376'
  | 'UBL-CR-377'
  | 'UBL-CR-378'
  | 'UBL-CR-379'
  | 'UBL-CR-380'
  | 'UBL-CR-381'
  | 'UBL-CR-382'
  | 'UBL-CR-383'
  | 'UBL-CR-384'
  | 'UBL-CR-385'
  | 'UBL-CR-386'
  | 'UBL-CR-387'
  | 'UBL-CR-388'
  | 'UBL-CR-389'
  | 'UBL-CR-390'
  | 'UBL-CR-391'
  | 'UBL-CR-392'
  | 'UBL-CR-393'
  | 'UBL-CR-394'
  | 'UBL-CR-395'
  | 'UBL-CR-396'
  | 'UBL-CR-397'
  | 'UBL-CR-398'
  | 'UBL-CR-399'
  | 'UBL-CR-400'
  | 'UBL-CR-401'
  | 'UBL-CR-402'
  | 'UBL-CR-403'
  | 'UBL-CR-404'
  | 'UBL-CR-405'
  | 'UBL-CR-406'
  | 'UBL-CR-407'
  | 'UBL-CR-408'
  | 'UBL-CR-409'
  | 'UBL-CR-410'
  | 'UBL-CR-411'
  | 'UBL-CR-412'
  | 'UBL-CR-413'
  | 'UBL-CR-414'
  | 'UBL-CR-415'
  | 'UBL-CR-416'
  | 'UBL-CR-417'
  | 'UBL-CR-418'
  | 'UBL-CR-419'
  | 'UBL-CR-420'
  | 'UBL-CR-421'
  | 'UBL-CR-422'
  | 'UBL-CR-424'
  | 'UBL-CR-425'
  | 'UBL-CR-426'
  | 'UBL-CR-427'
  | 'UBL-CR-428'
  | 'UBL-CR-429'
  | 'UBL-CR-430'
  | 'UBL-CR-431'
  | 'UBL-CR-432'
  | 'UBL-CR-433'
  | 'UBL-CR-434'
  | 'UBL-CR-435'
  | 'UBL-CR-436'
  | 'UBL-CR-437'
  | 'UBL-CR-438'
  | 'UBL-CR-439'
  | 'UBL-CR-440'
  | 'UBL-CR-441'
  | 'UBL-CR-442'
  | 'UBL-CR-443'
  | 'UBL-CR-444'
  | 'UBL-CR-445'
  | 'UBL-CR-446'
  | 'UBL-CR-447'
  | 'UBL-CR-448'
  | 'UBL-CR-449'
  | 'UBL-CR-450'
  | 'UBL-CR-451'
  | 'UBL-CR-452'
  | 'UBL-CR-453'
  | 'UBL-CR-454'
  | 'UBL-CR-455'
  | 'UBL-CR-456'
  | 'UBL-CR-457'
  | 'UBL-CR-458'
  | 'UBL-CR-459'
  | 'UBL-CR-460'
  | 'UBL-CR-461'
  | 'UBL-CR-462'
  | 'UBL-CR-463'
  | 'UBL-CR-464'
  | 'UBL-CR-465'
  | 'UBL-CR-466'
  | 'UBL-CR-467'
  | 'UBL-CR-468'
  | 'UBL-CR-469'
  | 'UBL-CR-470'
  | 'UBL-CR-471'
  | 'UBL-CR-472'
  | 'UBL-CR-473'
  | 'UBL-CR-474'
  | 'UBL-CR-475'
  | 'UBL-CR-476'
  | 'UBL-CR-477'
  | 'UBL-CR-478'
  | 'UBL-CR-479'
  | 'UBL-CR-480'
  | 'UBL-CR-481'
  | 'UBL-CR-482'
  | 'UBL-CR-483'
  | 'UBL-CR-484'
  | 'UBL-CR-485'
  | 'UBL-CR-486'
  | 'UBL-CR-487'
  | 'UBL-CR-488'
  | 'UBL-CR-489'
  | 'UBL-CR-490'
  | 'UBL-CR-491'
  | 'UBL-CR-492'
  | 'UBL-CR-493'
  | 'UBL-CR-494'
  | 'UBL-CR-495'
  | 'UBL-CR-496'
  | 'UBL-CR-497'
  | 'UBL-CR-498'
  | 'UBL-CR-499'
  | 'UBL-CR-500'
  | 'UBL-CR-501'
  | 'UBL-CR-502'
  | 'UBL-CR-503'
  | 'UBL-CR-504'
  | 'UBL-CR-505'
  | 'UBL-CR-506'
  | 'UBL-CR-507'
  | 'UBL-CR-508'
  | 'UBL-CR-509'
  | 'UBL-CR-510'
  | 'UBL-CR-511'
  | 'UBL-CR-512'
  | 'UBL-CR-513'
  | 'UBL-CR-514'
  | 'UBL-CR-515'
  | 'UBL-CR-516'
  | 'UBL-CR-517'
  | 'UBL-CR-518'
  | 'UBL-CR-519'
  | 'UBL-CR-520'
  | 'UBL-CR-521'
  | 'UBL-CR-522'
  | 'UBL-CR-523'
  | 'UBL-CR-524'
  | 'UBL-CR-525'
  | 'UBL-CR-526'
  | 'UBL-CR-527'
  | 'UBL-CR-528'
  | 'UBL-CR-529'
  | 'UBL-CR-530'
  | 'UBL-CR-531'
  | 'UBL-CR-532'
  | 'UBL-CR-533'
  | 'UBL-CR-534'
  | 'UBL-CR-535'
  | 'UBL-CR-537'
  | 'UBL-CR-538'
  | 'UBL-CR-539'
  | 'UBL-CR-540'
  | 'UBL-CR-541'
  | 'UBL-CR-542'
  | 'UBL-CR-543'
  | 'UBL-CR-544'
  | 'UBL-CR-545'
  | 'UBL-CR-546'
  | 'UBL-CR-547'
  | 'UBL-CR-548'
  | 'UBL-CR-549'
  | 'UBL-CR-550'
  | 'UBL-CR-551'
  | 'UBL-CR-552'
  | 'UBL-CR-553'
  | 'UBL-CR-554'
  | 'UBL-CR-555'
  | 'UBL-CR-556'
  | 'UBL-CR-557'
  | 'UBL-CR-558'
  | 'UBL-CR-559'
  | 'UBL-CR-560'
  | 'UBL-CR-561'
  | 'UBL-CR-562'
  | 'UBL-CR-563'
  | 'UBL-CR-564'
  | 'UBL-CR-565'
  | 'UBL-CR-566'
  | 'UBL-CR-567'
  | 'UBL-CR-568'
  | 'UBL-CR-569'
  | 'UBL-CR-570'
  | 'UBL-CR-571'
  | 'UBL-CR-572'
  | 'UBL-CR-573'
  | 'UBL-CR-574'
  | 'UBL-CR-575'
  | 'UBL-CR-576'
  | 'UBL-CR-577'
  | 'UBL-CR-578'
  | 'UBL-CR-579'
  | 'UBL-CR-580'
  | 'UBL-CR-581'
  | 'UBL-CR-582'
  | 'UBL-CR-583'
  | 'UBL-CR-584'
  | 'UBL-CR-585'
  | 'UBL-CR-586'
  | 'UBL-CR-587'
  | 'UBL-CR-588'
  | 'UBL-CR-589'
  | 'UBL-CR-590'
  | 'UBL-CR-591'
  | 'UBL-CR-592'
  | 'UBL-CR-593'
  | 'UBL-CR-594'
  | 'UBL-CR-595'
  | 'UBL-CR-596'
  | 'UBL-CR-597'
  | 'UBL-CR-598'
  | 'UBL-CR-599'
  | 'UBL-CR-600'
  | 'UBL-CR-601'
  | 'UBL-CR-602'
  | 'UBL-CR-603'
  | 'UBL-CR-604'
  | 'UBL-CR-605'
  | 'UBL-CR-606'
  | 'UBL-CR-607'
  | 'UBL-CR-608'
  | 'UBL-CR-609'
  | 'UBL-CR-610'
  | 'UBL-CR-611'
  | 'UBL-CR-612'
  | 'UBL-CR-613'
  | 'UBL-CR-614'
  | 'UBL-CR-615'
  | 'UBL-CR-616'
  | 'UBL-CR-617'
  | 'UBL-CR-618'
  | 'UBL-CR-619'
  | 'UBL-CR-620'
  | 'UBL-CR-621'
  | 'UBL-CR-622'
  | 'UBL-CR-623'
  | 'UBL-CR-624'
  | 'UBL-CR-625'
  | 'UBL-CR-626'
  | 'UBL-CR-627'
  | 'UBL-CR-628'
  | 'UBL-CR-629'
  | 'UBL-CR-630'
  | 'UBL-CR-632'
  | 'UBL-CR-633'
  | 'UBL-CR-634'
  | 'UBL-CR-635'
  | 'UBL-CR-636'
  | 'UBL-CR-637'
  | 'UBL-CR-638'
  | 'UBL-CR-639'
  | 'UBL-CR-640'
  | 'UBL-CR-641'
  | 'UBL-CR-642'
  | 'UBL-CR-643'
  | 'UBL-CR-644'
  | 'UBL-CR-645'
  | 'UBL-CR-646'
  | 'UBL-CR-647'
  | 'UBL-CR-648'
  | 'UBL-CR-649'
  | 'UBL-CR-650'
  | 'UBL-CR-651'
  | 'UBL-CR-652'
  | 'UBL-CR-653'
  | 'UBL-CR-654'
  | 'UBL-CR-655'
  | 'UBL-CR-656'
  | 'UBL-CR-657'
  | 'UBL-CR-658'
  | 'UBL-CR-659'
  | 'UBL-CR-660'
  | 'UBL-CR-661'
  | 'UBL-CR-662'
  | 'UBL-CR-663'
  | 'UBL-CR-664'
  | 'UBL-CR-665'
  | 'UBL-CR-666'
  | 'UBL-CR-667'
  | 'UBL-CR-668'
  | 'UBL-CR-669'
  | 'UBL-CR-670'
  | 'UBL-CR-671'
  | 'UBL-CR-672'
  | 'UBL-CR-673'
  | 'UBL-CR-674'
  | 'UBL-CR-675'
  | 'UBL-CR-676'
  | 'UBL-CR-677'
  | 'UBL-CR-678'
  | 'UBL-CR-679'
  | 'UBL-CR-680'
  | 'UBL-CR-681'
  | 'UBL-CR-682'
  | 'UBL-DT-08'
  | 'UBL-DT-09'
  | 'UBL-DT-10'
  | 'UBL-DT-11'
  | 'UBL-DT-12'
  | 'UBL-DT-13'
  | 'UBL-DT-14'
  | 'UBL-DT-15'
  | 'UBL-DT-16'
  | 'UBL-DT-17'
  | 'UBL-DT-18'
  | 'UBL-DT-19'
  | 'UBL-DT-20'
  | 'UBL-DT-21'
  | 'UBL-DT-22'
  | 'UBL-DT-23'
  | 'UBL-DT-24'
  | 'UBL-DT-25'
  | 'UBL-DT-26'
  | 'UBL-DT-27'
  | 'UBL-DT-28'
  | 'UBL-SR-01'
  | 'UBL-SR-02'
  | 'UBL-SR-03'
  | 'UBL-SR-05'
  | 'UBL-SR-06'
  | 'UBL-SR-08'
  | 'UBL-SR-09'
  | 'UBL-SR-10'
  | 'UBL-SR-11'
  | 'UBL-SR-14'
  | 'UBL-SR-15'
  | 'UBL-SR-16'
  | 'UBL-SR-17'
  | 'UBL-SR-18'
  | 'UBL-SR-22'
  | 'UBL-SR-23'
  | 'UBL-SR-24'
  | 'UBL-SR-25'
  | 'UBL-SR-26'
  | 'UBL-SR-27'
  | 'UBL-SR-28'
  | 'UBL-SR-30'
  | 'UBL-SR-31'
  | 'UBL-SR-32'
  | 'UBL-SR-33'
  | 'UBL-SR-34'
  | 'UBL-SR-35'
  | 'UBL-SR-36'
  | 'UBL-SR-37'
  | 'UBL-SR-39'
  | 'UBL-SR-40'
  | 'UBL-SR-42'
  | 'UBL-SR-45'
  | 'UBL-SR-46'
  | 'UBL-SR-48'
  | 'UBL-SR-49'
  | 'UBL-SR-50'
  | 'UBL-SR-51'
  | 'UBL-SR-52'
  | 'UBL-SR-54'
  | 'UBL-SR-55'
  | 'UBL-SR-56';

/**
 * The 741 structural rules of EN 16931, keyed by id: the elements, attributes and
 * cardinalities the UBL subset does not allow, which only the XML can show. The validator never
 * emits these, so they are kept out of its runtime table (`SPEC_RULES`) and bundle; the parser
 * and the coverage gate read them from here.
 *
 * @example
 * ```ts
 * STRUCTURAL_RULES['UBL-CR-001'].severity; // 'warning'
 * ```
 */
export const STRUCTURAL_RULES: Readonly<Record<StructuralRuleId, SpecRule>> = {
  'UBL-CR-001': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-001/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include extensions',
    severity: 'warning',
  },
  'UBL-CR-002': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-002/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the UBLVersionID or it should be 2.1',
    severity: 'warning',
  },
  'UBL-CR-003': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-003/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ProfileExecutionID',
    severity: 'warning',
  },
  'UBL-CR-004': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-004/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-005': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-005/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the UUID',
    severity: 'warning',
  },
  'UBL-CR-006': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-006/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the IssueTime',
    severity: 'warning',
  },
  'UBL-CR-007': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-007/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PricingCurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-008': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-008/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentCurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-009': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-009/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentAlternativeCurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-010': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-010/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCostCode',
    severity: 'warning',
  },
  'UBL-CR-011': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-011/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the LineCountNumeric',
    severity: 'warning',
  },
  'UBL-CR-012': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-012/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoicePeriod StartTime',
    severity: 'warning',
  },
  'UBL-CR-013': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-013/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoicePeriod EndTime',
    severity: 'warning',
  },
  'UBL-CR-014': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-014/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoicePeriod DurationMeasure',
    severity: 'warning',
  },
  'UBL-CR-015': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-015/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoicePeriod Description',
    severity: 'warning',
  },
  'UBL-CR-016': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-016/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OrderReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-017': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-017/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OrderReference UUID',
    severity: 'warning',
  },
  'UBL-CR-018': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-018/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OrderReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-019': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-019/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OrderReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-020': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-020/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OrderReference CustomerReference',
    severity: 'warning',
  },
  'UBL-CR-021': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-021/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OrderReference OrderTypeCode',
    severity: 'warning',
  },
  'UBL-CR-022': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-022/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OrderReference DocumentReference',
    severity: 'warning',
  },
  'UBL-CR-023': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-023/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-024': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-024/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference UUID',
    severity: 'warning',
  },
  'UBL-CR-025': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-025/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-026': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-026/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference DocumentTypeCode',
    severity: 'warning',
  },
  'UBL-CR-027': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-027/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-028': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-028/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-029': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-029/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-030': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-030/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-031': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-031/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-032': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-032/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-033': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-033/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference DocumenDescription',
    severity: 'warning',
  },
  'UBL-CR-034': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-034/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference Attachment',
    severity: 'warning',
  },
  'UBL-CR-035': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-035/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-036': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-036/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-037': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-037/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-038': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-038/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the BillingReference SelfBilledInvoiceDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-039': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-039/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference CreditNoteDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-040': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-040/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the BillingReference SelfBilledCreditNoteDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-041': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-041/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference DebitNoteDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-042': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-042/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference ReminderDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-043': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-043/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference AdditionalDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-044': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-044/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BillingReference BillingReferenceLine',
    severity: 'warning',
  },
  'UBL-CR-045': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-045/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-046': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-046/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference UUID',
    severity: 'warning',
  },
  'UBL-CR-047': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-047/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-048': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-048/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-049': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-049/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference DocumentTypeCode',
    severity: 'warning',
  },
  'UBL-CR-050': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-050/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-051': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-051/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-052': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-052/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-053': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-053/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-054': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-054/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-055': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-055/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-056': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-056/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference DocumentDescription',
    severity: 'warning',
  },
  'UBL-CR-057': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-057/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference Attachment',
    severity: 'warning',
  },
  'UBL-CR-058': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-058/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-059': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-059/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-060': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-060/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DespatchDocumentReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-061': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-061/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-062': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-062/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference UUID',
    severity: 'warning',
  },
  'UBL-CR-063': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-063/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-064': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-064/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-065': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-065/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference DocumentTypeCode',
    severity: 'warning',
  },
  'UBL-CR-066': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-066/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-067': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-067/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-068': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-068/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-069': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-069/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-070': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-070/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-071': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-071/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-072': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-072/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference DocumentDescription',
    severity: 'warning',
  },
  'UBL-CR-073': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-073/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference Attachment',
    severity: 'warning',
  },
  'UBL-CR-074': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-074/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-075': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-075/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-076': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-076/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ReceiptDocumentReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-077': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-077/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the StatementDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-078': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-078/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-079': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-079/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference UUID',
    severity: 'warning',
  },
  'UBL-CR-080': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-080/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-081': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-081/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-082': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-082/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference DocumentTypeCode',
    severity: 'warning',
  },
  'UBL-CR-083': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-083/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-084': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-084/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-085': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-085/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-086': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-086/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-087': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-087/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-088': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-088/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-089': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-089/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference DocumentDescription',
    severity: 'warning',
  },
  'UBL-CR-090': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-090/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference Attachment',
    severity: 'warning',
  },
  'UBL-CR-091': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-091/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-092': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-092/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the OriginatorDocumentReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-093': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-093/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the OriginatorDocumentReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-094': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-094/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-095': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-095/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference UUID',
    severity: 'warning',
  },
  'UBL-CR-096': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-096/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-097': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-097/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-098': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-098/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference DocumentTypeCode',
    severity: 'warning',
  },
  'UBL-CR-099': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-099/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-100': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-100/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-101': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-101/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-102': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-102/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-103': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-103/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-104': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-104/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-105': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-105/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference DocumentDescription',
    severity: 'warning',
  },
  'UBL-CR-106': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-106/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference Attachment',
    severity: 'warning',
  },
  'UBL-CR-107': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-107/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-108': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-108/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-109': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-109/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ContractDocumentReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-110': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-110/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AdditionalDocumentReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-111': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-111/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AdditionalDocumentReference UUID',
    severity: 'warning',
  },
  'UBL-CR-112': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-112/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AdditionalDocumentReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-113': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-113/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AdditionalDocumentReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-114': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-114/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AdditionalDocumentReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-115': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-115/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AdditionalDocumentReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-116': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-116/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AdditionalDocumentReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-117': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-117/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AdditionalDocumentReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-118': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-118/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AdditionalDocumentReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-119': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-119/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AdditionalDocumentReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-121': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-121/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External DocumentHash',
    severity: 'warning',
  },
  'UBL-CR-122': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-122/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External HashAlgorithmMethod',
    severity: 'warning',
  },
  'UBL-CR-123': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-123/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External ExpiryDate',
    severity: 'warning',
  },
  'UBL-CR-124': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-124/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External ExpiryTime',
    severity: 'warning',
  },
  'UBL-CR-125': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-125/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External MimeCode',
    severity: 'warning',
  },
  'UBL-CR-126': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-126/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External FormatCode',
    severity: 'warning',
  },
  'UBL-CR-127': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-127/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External EncodingCode',
    severity: 'warning',
  },
  'UBL-CR-128': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-128/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External CharacterSetCode',
    severity: 'warning',
  },
  'UBL-CR-129': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-129/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External FileName',
    severity: 'warning',
  },
  'UBL-CR-130': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-130/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AdditionalDocumentReference Attachment External Descriprion',
    severity: 'warning',
  },
  'UBL-CR-131': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-131/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AdditionalDocumentReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-132': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-132/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AdditionalDocumentReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-133': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-133/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AdditionalDocumentReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-134': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-134/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ProjectReference UUID',
    severity: 'warning',
  },
  'UBL-CR-135': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-135/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ProjectReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-136': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-136/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ProjectReference WorkPhaseReference',
    severity: 'warning',
  },
  'UBL-CR-137': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-137/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Signature',
    severity: 'warning',
  },
  'UBL-CR-138': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-138/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty CustomerAssignedAccountID',
    severity: 'warning',
  },
  'UBL-CR-139': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-139/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty AdditionalAccountID',
    severity: 'warning',
  },
  'UBL-CR-140': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-140/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty DataSendingCapability',
    severity: 'warning',
  },
  'UBL-CR-141': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-141/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty Party MarkCareIndicator',
    severity: 'warning',
  },
  'UBL-CR-142': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-142/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party MarkAttentionIndicator',
    severity: 'warning',
  },
  'UBL-CR-143': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-143/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty Party WebsiteURI',
    severity: 'warning',
  },
  'UBL-CR-144': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-144/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty Party LogoReferenceID',
    severity: 'warning',
  },
  'UBL-CR-145': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-145/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party IndustryClassificationCode',
    severity: 'warning',
  },
  'UBL-CR-146': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-146/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty Party Language',
    severity: 'warning',
  },
  'UBL-CR-147': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-147/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress ID',
    severity: 'warning',
  },
  'UBL-CR-148': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-148/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress AddressTypeCode',
    severity: 'warning',
  },
  'UBL-CR-149': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-149/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress AddressFormatCode',
    severity: 'warning',
  },
  'UBL-CR-150': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-150/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress Postbox',
    severity: 'warning',
  },
  'UBL-CR-151': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-151/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress Floor',
    severity: 'warning',
  },
  'UBL-CR-152': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-152/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress Room',
    severity: 'warning',
  },
  'UBL-CR-153': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-153/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress BlockName',
    severity: 'warning',
  },
  'UBL-CR-154': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-154/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress BuildingName',
    severity: 'warning',
  },
  'UBL-CR-155': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-155/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress BuildingNumber',
    severity: 'warning',
  },
  'UBL-CR-156': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-156/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress InhouseMail',
    severity: 'warning',
  },
  'UBL-CR-157': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-157/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress Department',
    severity: 'warning',
  },
  'UBL-CR-158': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-158/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress MarkAttention',
    severity: 'warning',
  },
  'UBL-CR-159': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-159/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress MarkCare',
    severity: 'warning',
  },
  'UBL-CR-160': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-160/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress PlotIdentification',
    severity: 'warning',
  },
  'UBL-CR-161': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-161/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress CitySubdivisionName',
    severity: 'warning',
  },
  'UBL-CR-162': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-162/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress CountrySubentityCode',
    severity: 'warning',
  },
  'UBL-CR-163': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-163/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress Region',
    severity: 'warning',
  },
  'UBL-CR-164': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-164/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress District',
    severity: 'warning',
  },
  'UBL-CR-165': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-165/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress TimezoneOffset',
    severity: 'warning',
  },
  'UBL-CR-166': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-166/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress Country Name',
    severity: 'warning',
  },
  'UBL-CR-167': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-167/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PostalAddress LocationCoordinate',
    severity: 'warning',
  },
  'UBL-CR-168': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-168/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty Party PhysicalLocation',
    severity: 'warning',
  },
  'UBL-CR-169': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-169/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme RegistrationName',
    severity: 'warning',
  },
  'UBL-CR-170': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-170/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme TaxLevelCode',
    severity: 'warning',
  },
  'UBL-CR-171': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-171/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme ExemptionReasonCode',
    severity: 'warning',
  },
  'UBL-CR-172': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-172/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme ExemptionReason',
    severity: 'warning',
  },
  'UBL-CR-173': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-173/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme RegistrationAddress',
    severity: 'warning',
  },
  'UBL-CR-174': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-174/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme TaxScheme Name',
    severity: 'warning',
  },
  'UBL-CR-175': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-175/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme TaxScheme TaxTypeCode',
    severity: 'warning',
  },
  'UBL-CR-176': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-176/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme TaxScheme CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-177': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-177/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyTaxScheme TaxScheme JurisdictionRegionAddress',
    severity: 'warning',
  },
  'UBL-CR-178': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-178/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity RegistrationDate',
    severity: 'warning',
  },
  'UBL-CR-179': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-179/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity RegistrationExpirationDate',
    severity: 'warning',
  },
  'UBL-CR-180': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-180/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity CompanyLegalFormCode',
    severity: 'warning',
  },
  'UBL-CR-181': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-181/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity SoleProprietorshipIndicator',
    severity: 'warning',
  },
  'UBL-CR-182': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-182/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity CompanyLiquidationStatusCode',
    severity: 'warning',
  },
  'UBL-CR-183': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-183/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity CorporateStockAmount',
    severity: 'warning',
  },
  'UBL-CR-184': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-184/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity FullyPaidSharesIndicator',
    severity: 'warning',
  },
  'UBL-CR-185': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-185/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity RegistrationAddress',
    severity: 'warning',
  },
  'UBL-CR-186': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-186/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity CorporateRegistrationScheme',
    severity: 'warning',
  },
  'UBL-CR-187': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-187/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity HeadOfficeParty',
    severity: 'warning',
  },
  'UBL-CR-188': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-188/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party PartyLegalEntity ShareholderParty',
    severity: 'warning',
  },
  'UBL-CR-189': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-189/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty Party Contact ID',
    severity: 'warning',
  },
  'UBL-CR-190': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-190/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty Party Contact Telefax',
    severity: 'warning',
  },
  'UBL-CR-191': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-191/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty Party Contact Note',
    severity: 'warning',
  },
  'UBL-CR-192': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-192/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party Contact OtherCommunication',
    severity: 'warning',
  },
  'UBL-CR-193': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-193/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty Party Person',
    severity: 'warning',
  },
  'UBL-CR-194': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-194/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty Party AgentParty',
    severity: 'warning',
  },
  'UBL-CR-195': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-195/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingSupplierParty Party ServiceProviderParty',
    severity: 'warning',
  },
  'UBL-CR-196': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-196/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty Party PowerOfAttorney',
    severity: 'warning',
  },
  'UBL-CR-197': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-197/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty Party FinancialAccount',
    severity: 'warning',
  },
  'UBL-CR-198': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-198/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty DespatchContact',
    severity: 'warning',
  },
  'UBL-CR-199': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-199/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty AccountingContact',
    severity: 'warning',
  },
  'UBL-CR-200': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-200/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingSupplierParty SellerContact',
    severity: 'warning',
  },
  'UBL-CR-201': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-201/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty CustomerAssignedAccountID',
    severity: 'warning',
  },
  'UBL-CR-202': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-202/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty SupplierAssignedAccountID',
    severity: 'warning',
  },
  'UBL-CR-203': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-203/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty AdditionalAccountID',
    severity: 'warning',
  },
  'UBL-CR-204': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-204/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty Party MarkCareIndicator',
    severity: 'warning',
  },
  'UBL-CR-205': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-205/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party MarkAttentionIndicator',
    severity: 'warning',
  },
  'UBL-CR-206': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-206/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty Party WebsiteURI',
    severity: 'warning',
  },
  'UBL-CR-207': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-207/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty Party LogoReferenceID',
    severity: 'warning',
  },
  'UBL-CR-208': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-208/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party IndustryClassificationCode',
    severity: 'warning',
  },
  'UBL-CR-209': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-209/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty Party Language',
    severity: 'warning',
  },
  'UBL-CR-210': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-210/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress ID',
    severity: 'warning',
  },
  'UBL-CR-211': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-211/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress AddressTypeCode',
    severity: 'warning',
  },
  'UBL-CR-212': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-212/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress AddressFormatCode',
    severity: 'warning',
  },
  'UBL-CR-213': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-213/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress Postbox',
    severity: 'warning',
  },
  'UBL-CR-214': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-214/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress Floor',
    severity: 'warning',
  },
  'UBL-CR-215': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-215/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress Room',
    severity: 'warning',
  },
  'UBL-CR-216': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-216/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress BlockName',
    severity: 'warning',
  },
  'UBL-CR-217': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-217/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress BuildingName',
    severity: 'warning',
  },
  'UBL-CR-218': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-218/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress BuildingNumber',
    severity: 'warning',
  },
  'UBL-CR-219': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-219/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress InhouseMail',
    severity: 'warning',
  },
  'UBL-CR-220': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-220/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress Department',
    severity: 'warning',
  },
  'UBL-CR-221': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-221/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress MarkAttention',
    severity: 'warning',
  },
  'UBL-CR-222': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-222/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress MarkCare',
    severity: 'warning',
  },
  'UBL-CR-223': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-223/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress PlotIdentification',
    severity: 'warning',
  },
  'UBL-CR-224': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-224/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress CitySubdivisionName',
    severity: 'warning',
  },
  'UBL-CR-225': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-225/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress CountrySubentityCode',
    severity: 'warning',
  },
  'UBL-CR-226': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-226/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress Region',
    severity: 'warning',
  },
  'UBL-CR-227': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-227/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress District',
    severity: 'warning',
  },
  'UBL-CR-228': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-228/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress TimezoneOffset',
    severity: 'warning',
  },
  'UBL-CR-229': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-229/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress Country Name',
    severity: 'warning',
  },
  'UBL-CR-230': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-230/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PostalAddress LocationCoordinate',
    severity: 'warning',
  },
  'UBL-CR-231': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-231/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty Party PhysicalLocation',
    severity: 'warning',
  },
  'UBL-CR-232': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-232/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme RegistrationName',
    severity: 'warning',
  },
  'UBL-CR-233': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-233/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme TaxLevelCode',
    severity: 'warning',
  },
  'UBL-CR-234': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-234/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme ExemptionReasonCode',
    severity: 'warning',
  },
  'UBL-CR-235': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-235/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme ExemptionReason',
    severity: 'warning',
  },
  'UBL-CR-236': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-236/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme RegistrationAddress',
    severity: 'warning',
  },
  'UBL-CR-237': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-237/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme TaxScheme Name',
    severity: 'warning',
  },
  'UBL-CR-238': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-238/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme TaxScheme TaxTypeCode',
    severity: 'warning',
  },
  'UBL-CR-239': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-239/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme TaxScheme CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-240': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-240/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyTaxScheme TaxScheme JurisdictionRegionAddress',
    severity: 'warning',
  },
  'UBL-CR-241': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-241/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity RegistrationDate',
    severity: 'warning',
  },
  'UBL-CR-242': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-242/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity RegistrationExpirationDate',
    severity: 'warning',
  },
  'UBL-CR-243': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-243/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity CompanyLegalFormCode',
    severity: 'warning',
  },
  'UBL-CR-244': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-244/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity CompanyLegalForm',
    severity: 'warning',
  },
  'UBL-CR-245': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-245/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity SoleProprietorshipIndicator',
    severity: 'warning',
  },
  'UBL-CR-246': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-246/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity CompanyLiquidationStatusCode',
    severity: 'warning',
  },
  'UBL-CR-247': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-247/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity CorporateStockAmount',
    severity: 'warning',
  },
  'UBL-CR-248': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-248/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity FullyPaidSharesIndicator',
    severity: 'warning',
  },
  'UBL-CR-249': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-249/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity RegistrationAddress',
    severity: 'warning',
  },
  'UBL-CR-250': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-250/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity CorporateRegistrationScheme',
    severity: 'warning',
  },
  'UBL-CR-251': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-251/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity HeadOfficeParty',
    severity: 'warning',
  },
  'UBL-CR-252': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-252/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party PartyLegalEntity ShareholderParty',
    severity: 'warning',
  },
  'UBL-CR-253': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-253/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty Party Contact ID',
    severity: 'warning',
  },
  'UBL-CR-254': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-254/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty Party Contact Telefax',
    severity: 'warning',
  },
  'UBL-CR-255': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-255/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty Party Contact Note',
    severity: 'warning',
  },
  'UBL-CR-256': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-256/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party Contact OtherCommunication',
    severity: 'warning',
  },
  'UBL-CR-257': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-257/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty Party Person',
    severity: 'warning',
  },
  'UBL-CR-258': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-258/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty Party AgentParty',
    severity: 'warning',
  },
  'UBL-CR-259': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-259/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AccountingCustomerParty Party ServiceProviderParty',
    severity: 'warning',
  },
  'UBL-CR-260': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-260/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty Party PowerOfAttorney',
    severity: 'warning',
  },
  'UBL-CR-261': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-261/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty Party FinancialAccount',
    severity: 'warning',
  },
  'UBL-CR-262': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-262/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty DeliveryContact',
    severity: 'warning',
  },
  'UBL-CR-263': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-263/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty AccountingContact',
    severity: 'warning',
  },
  'UBL-CR-264': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-264/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AccountingCustomerParty BuyerContact',
    severity: 'warning',
  },
  'UBL-CR-265': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-265/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty MarkCareIndicator',
    severity: 'warning',
  },
  'UBL-CR-266': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-266/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty MarkAttentionIndicator',
    severity: 'warning',
  },
  'UBL-CR-267': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-267/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty WebsiteURI',
    severity: 'warning',
  },
  'UBL-CR-268': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-268/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty LogoReferenceID',
    severity: 'warning',
  },
  'UBL-CR-269': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-269/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty EndpointID',
    severity: 'warning',
  },
  'UBL-CR-270': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-270/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty IndustryClassificationCode',
    severity: 'warning',
  },
  'UBL-CR-271': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-271/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty Language',
    severity: 'warning',
  },
  'UBL-CR-272': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-272/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty PostalAddress',
    severity: 'warning',
  },
  'UBL-CR-273': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-273/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty PhysicalLocation',
    severity: 'warning',
  },
  'UBL-CR-274': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-274/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty PartyTaxScheme',
    severity: 'warning',
  },
  'UBL-CR-275': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-275/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty PartyLegalEntity RegistrationName',
    severity: 'warning',
  },
  'UBL-CR-276': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-276/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty PartyLegalEntity RegistrationDate',
    severity: 'warning',
  },
  'UBL-CR-277': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-277/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity RegistrationExpirationDate',
    severity: 'warning',
  },
  'UBL-CR-278': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-278/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity CompanyLegalFormCode',
    severity: 'warning',
  },
  'UBL-CR-279': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-279/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty PartyLegalEntity CompanyLegalForm',
    severity: 'warning',
  },
  'UBL-CR-280': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-280/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity SoleProprietorshipIndicator',
    severity: 'warning',
  },
  'UBL-CR-281': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-281/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity CompanyLiquidationStatusCode',
    severity: 'warning',
  },
  'UBL-CR-282': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-282/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity CorporateStockAmount',
    severity: 'warning',
  },
  'UBL-CR-283': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-283/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity FullyPaidSharesIndicator',
    severity: 'warning',
  },
  'UBL-CR-284': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-284/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty PartyLegalEntity RegistrationAddress',
    severity: 'warning',
  },
  'UBL-CR-285': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-285/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PayeeParty PartyLegalEntity CorporateRegistrationScheme',
    severity: 'warning',
  },
  'UBL-CR-286': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-286/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty PartyLegalEntity HeadOfficeParty',
    severity: 'warning',
  },
  'UBL-CR-287': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-287/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty PartyLegalEntity ShareholderParty',
    severity: 'warning',
  },
  'UBL-CR-288': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-288/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty Contact',
    severity: 'warning',
  },
  'UBL-CR-289': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-289/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty Person',
    severity: 'warning',
  },
  'UBL-CR-290': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-290/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty AgentParty',
    severity: 'warning',
  },
  'UBL-CR-291': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-291/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty ServiceProviderParty',
    severity: 'warning',
  },
  'UBL-CR-292': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-292/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty PowerOfAttorney',
    severity: 'warning',
  },
  'UBL-CR-293': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-293/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeParty FinancialAccount',
    severity: 'warning',
  },
  'UBL-CR-294': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-294/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the BuyerCustomerParty',
    severity: 'warning',
  },
  'UBL-CR-295': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-295/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the SellerSupplierParty',
    severity: 'warning',
  },
  'UBL-CR-296': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-296/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty MarkCareIndicator',
    severity: 'warning',
  },
  'UBL-CR-297': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-297/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty MarkAttentionIndicator',
    severity: 'warning',
  },
  'UBL-CR-298': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-298/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty WebsiteURI',
    severity: 'warning',
  },
  'UBL-CR-299': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-299/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty LogoReferenceID',
    severity: 'warning',
  },
  'UBL-CR-300': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-300/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty EndpointID',
    severity: 'warning',
  },
  'UBL-CR-301': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-301/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty IndustryClassificationCode',
    severity: 'warning',
  },
  'UBL-CR-302': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-302/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty PartyIdentification',
    severity: 'warning',
  },
  'UBL-CR-303': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-303/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty Language',
    severity: 'warning',
  },
  'UBL-CR-304': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-304/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress ID',
    severity: 'warning',
  },
  'UBL-CR-305': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-305/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress AddressTypeCode',
    severity: 'warning',
  },
  'UBL-CR-306': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-306/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress AddressFormatCode',
    severity: 'warning',
  },
  'UBL-CR-307': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-307/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress Postbox',
    severity: 'warning',
  },
  'UBL-CR-308': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-308/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress Floor',
    severity: 'warning',
  },
  'UBL-CR-309': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-309/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress Room',
    severity: 'warning',
  },
  'UBL-CR-310': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-310/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress BlockName',
    severity: 'warning',
  },
  'UBL-CR-311': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-311/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress BuildingName',
    severity: 'warning',
  },
  'UBL-CR-312': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-312/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress BuildingNumber',
    severity: 'warning',
  },
  'UBL-CR-313': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-313/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress InhouseMail',
    severity: 'warning',
  },
  'UBL-CR-314': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-314/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress Department',
    severity: 'warning',
  },
  'UBL-CR-315': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-315/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress MarkAttention',
    severity: 'warning',
  },
  'UBL-CR-316': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-316/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress MarkCare',
    severity: 'warning',
  },
  'UBL-CR-317': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-317/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress PlotIdentification',
    severity: 'warning',
  },
  'UBL-CR-318': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-318/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress CitySubdivisionName',
    severity: 'warning',
  },
  'UBL-CR-319': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-319/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress CountrySubentityCode',
    severity: 'warning',
  },
  'UBL-CR-320': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-320/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress Region',
    severity: 'warning',
  },
  'UBL-CR-321': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-321/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty PostalAddress District',
    severity: 'warning',
  },
  'UBL-CR-322': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-322/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress TimezoneOffset',
    severity: 'warning',
  },
  'UBL-CR-323': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-323/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress Country Name',
    severity: 'warning',
  },
  'UBL-CR-324': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-324/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PostalAddress LocationCoordinate',
    severity: 'warning',
  },
  'UBL-CR-325': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-325/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty PhysicalLocation',
    severity: 'warning',
  },
  'UBL-CR-326': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-326/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme RegistrationName',
    severity: 'warning',
  },
  'UBL-CR-327': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-327/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme TaxLevelCode',
    severity: 'warning',
  },
  'UBL-CR-328': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-328/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme ExemptionReasonCode',
    severity: 'warning',
  },
  'UBL-CR-329': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-329/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme ExemptionReason',
    severity: 'warning',
  },
  'UBL-CR-330': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-330/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme RegistrationAddress',
    severity: 'warning',
  },
  'UBL-CR-331': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-331/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme TaxScheme Name',
    severity: 'warning',
  },
  'UBL-CR-332': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-332/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme TaxScheme TaxTypeCode',
    severity: 'warning',
  },
  'UBL-CR-333': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-333/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme TaxScheme CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-334': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-334/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxRepresentativeParty PartyTaxScheme TaxScheme JurisdictionRegionAddress',
    severity: 'warning',
  },
  'UBL-CR-335': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-335/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty PartyLegalEntity',
    severity: 'warning',
  },
  'UBL-CR-336': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-336/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty Contact',
    severity: 'warning',
  },
  'UBL-CR-337': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-337/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty Person',
    severity: 'warning',
  },
  'UBL-CR-338': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-338/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty AgentParty',
    severity: 'warning',
  },
  'UBL-CR-339': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-339/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty ServiceProviderParty',
    severity: 'warning',
  },
  'UBL-CR-340': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-340/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty PowerOfAttorney',
    severity: 'warning',
  },
  'UBL-CR-341': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-341/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxRepresentativeParty FinancialAccount',
    severity: 'warning',
  },
  'UBL-CR-342': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-342/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery ID',
    severity: 'warning',
  },
  'UBL-CR-343': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-343/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery Quantity',
    severity: 'warning',
  },
  'UBL-CR-344': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-344/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery MinimumQuantity',
    severity: 'warning',
  },
  'UBL-CR-345': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-345/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery MaximumQuantity',
    severity: 'warning',
  },
  'UBL-CR-346': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-346/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery ActualDeliveryTime',
    severity: 'warning',
  },
  'UBL-CR-347': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-347/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery LatestDeliveryDate',
    severity: 'warning',
  },
  'UBL-CR-348': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-348/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery LatestDeliveryTime',
    severity: 'warning',
  },
  'UBL-CR-349': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-349/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery ReleaseID',
    severity: 'warning',
  },
  'UBL-CR-350': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-350/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery TrackingID',
    severity: 'warning',
  },
  'UBL-CR-351': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-351/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Description',
    severity: 'warning',
  },
  'UBL-CR-352': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-352/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Conditions',
    severity: 'warning',
  },
  'UBL-CR-353': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-353/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation CountrySubentity',
    severity: 'warning',
  },
  'UBL-CR-354': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-354/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation CountrySubentityCode',
    severity: 'warning',
  },
  'UBL-CR-355': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-355/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation LocationTypeCode',
    severity: 'warning',
  },
  'UBL-CR-356': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-356/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation InformationURI',
    severity: 'warning',
  },
  'UBL-CR-357': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-357/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Name',
    severity: 'warning',
  },
  'UBL-CR-358': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-358/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-359': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-359/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address ID',
    severity: 'warning',
  },
  'UBL-CR-360': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-360/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address AddressTypeCode',
    severity: 'warning',
  },
  'UBL-CR-361': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-361/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address AddressFormatCode',
    severity: 'warning',
  },
  'UBL-CR-362': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-362/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address Postbox',
    severity: 'warning',
  },
  'UBL-CR-363': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-363/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address Floor',
    severity: 'warning',
  },
  'UBL-CR-364': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-364/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address Room',
    severity: 'warning',
  },
  'UBL-CR-365': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-365/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address BlockName',
    severity: 'warning',
  },
  'UBL-CR-366': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-366/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address BuildingName',
    severity: 'warning',
  },
  'UBL-CR-367': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-367/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address BuildingNumber',
    severity: 'warning',
  },
  'UBL-CR-368': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-368/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address InhouseMail',
    severity: 'warning',
  },
  'UBL-CR-369': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-369/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address Department',
    severity: 'warning',
  },
  'UBL-CR-370': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-370/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address MarkAttention',
    severity: 'warning',
  },
  'UBL-CR-371': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-371/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address MarkCare',
    severity: 'warning',
  },
  'UBL-CR-372': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-372/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address PlotIdentification',
    severity: 'warning',
  },
  'UBL-CR-373': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-373/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address CitySubdivisionName',
    severity: 'warning',
  },
  'UBL-CR-374': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-374/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address CountrySubentityCode',
    severity: 'warning',
  },
  'UBL-CR-375': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-375/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address Region',
    severity: 'warning',
  },
  'UBL-CR-376': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-376/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address District',
    severity: 'warning',
  },
  'UBL-CR-377': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-377/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address TimezoneOffset',
    severity: 'warning',
  },
  'UBL-CR-378': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-378/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation Address Country Name',
    severity: 'warning',
  },
  'UBL-CR-379': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-379/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the Delivery DeliveryLocation Address LocationCoordinate',
    severity: 'warning',
  },
  'UBL-CR-380': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-380/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation SubsidiaryLocation',
    severity: 'warning',
  },
  'UBL-CR-381': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-381/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryLocation LocationCoordinate',
    severity: 'warning',
  },
  'UBL-CR-382': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-382/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery AlternativeDeliveryLocation',
    severity: 'warning',
  },
  'UBL-CR-383': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-383/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery RequestedDeliveryPeriod',
    severity: 'warning',
  },
  'UBL-CR-384': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-384/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery EstimatedDeliveryPeriod',
    severity: 'warning',
  },
  'UBL-CR-385': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-385/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery CarrierParty',
    severity: 'warning',
  },
  'UBL-CR-386': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-386/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty MarkCareIndicator',
    severity: 'warning',
  },
  'UBL-CR-387': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-387/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty MarkAttentionIndicator',
    severity: 'warning',
  },
  'UBL-CR-388': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-388/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty WebsiteURI',
    severity: 'warning',
  },
  'UBL-CR-389': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-389/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty LogoReferenceID',
    severity: 'warning',
  },
  'UBL-CR-390': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-390/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty EndpointID',
    severity: 'warning',
  },
  'UBL-CR-391': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-391/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty IndustryClassificationCode',
    severity: 'warning',
  },
  'UBL-CR-392': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-392/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty PartyIdentification',
    severity: 'warning',
  },
  'UBL-CR-393': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-393/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty Language',
    severity: 'warning',
  },
  'UBL-CR-394': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-394/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty PostalAddress',
    severity: 'warning',
  },
  'UBL-CR-395': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-395/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty PhysicalLocation',
    severity: 'warning',
  },
  'UBL-CR-396': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-396/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty PartyTaxScheme',
    severity: 'warning',
  },
  'UBL-CR-397': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-397/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty PartyLegalEntity',
    severity: 'warning',
  },
  'UBL-CR-398': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-398/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty Contact',
    severity: 'warning',
  },
  'UBL-CR-399': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-399/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty Person',
    severity: 'warning',
  },
  'UBL-CR-400': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-400/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty AgentParty',
    severity: 'warning',
  },
  'UBL-CR-401': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-401/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty ServiceProviderParty',
    severity: 'warning',
  },
  'UBL-CR-402': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-402/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty PowerOfAttorney',
    severity: 'warning',
  },
  'UBL-CR-403': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-403/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryParty FinancialAccount',
    severity: 'warning',
  },
  'UBL-CR-404': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-404/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery NotifyParty',
    severity: 'warning',
  },
  'UBL-CR-405': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-405/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery Despatch',
    severity: 'warning',
  },
  'UBL-CR-406': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-406/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryTerms',
    severity: 'warning',
  },
  'UBL-CR-407': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-407/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery MinimumDeliveryUnit',
    severity: 'warning',
  },
  'UBL-CR-408': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-408/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery MaximumDeliveryUnit',
    severity: 'warning',
  },
  'UBL-CR-409': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-409/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery Shipment',
    severity: 'warning',
  },
  'UBL-CR-410': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-410/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DeliveryTerms',
    severity: 'warning',
  },
  'UBL-CR-411': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-411/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans ID',
    severity: 'warning',
  },
  'UBL-CR-412': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-412/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans PaymentDueDate',
    severity: 'warning',
  },
  'UBL-CR-413': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-413/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans PaymentChannelCode',
    severity: 'warning',
  },
  'UBL-CR-414': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-414/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans InstructionID',
    severity: 'warning',
  },
  'UBL-CR-415': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-415/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans CardAccount CardTypeCode',
    severity: 'warning',
  },
  'UBL-CR-416': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-416/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans CardAccount ValidityStartDate',
    severity: 'warning',
  },
  'UBL-CR-417': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-417/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans CardAccount ExpiryDate',
    severity: 'warning',
  },
  'UBL-CR-418': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-418/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans CardAccount IssuerID',
    severity: 'warning',
  },
  'UBL-CR-419': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-419/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans CardAccount IssueNumberID',
    severity: 'warning',
  },
  'UBL-CR-420': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-420/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans CardAccount CV2ID',
    severity: 'warning',
  },
  'UBL-CR-421': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-421/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans CardAccount CardChipCode',
    severity: 'warning',
  },
  'UBL-CR-422': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-422/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans CardAccount ChipApplicationID',
    severity: 'warning',
  },
  'UBL-CR-424': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-424/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount AliasName',
    severity: 'warning',
  },
  'UBL-CR-425': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-425/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount AccountTypeCode',
    severity: 'warning',
  },
  'UBL-CR-426': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-426/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount AccountFormatCode',
    severity: 'warning',
  },
  'UBL-CR-427': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-427/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-428': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-428/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount PaymentNote',
    severity: 'warning',
  },
  'UBL-CR-429': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-429/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount FinancialInstitutionBranch Name',
    severity: 'warning',
  },
  'UBL-CR-430': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-430/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount FinancialInstitutionBranch FinancialInstitution Name',
    severity: 'warning',
  },
  'UBL-CR-431': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-431/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount FinancialInstitutionBranch FinancialInstitution Address',
    severity: 'warning',
  },
  'UBL-CR-432': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-432/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount FinancialInstitutionBranch Address',
    severity: 'warning',
  },
  'UBL-CR-433': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-433/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans PayeeFinancialAccount Country',
    severity: 'warning',
  },
  'UBL-CR-434': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-434/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans CreditAccount',
    severity: 'warning',
  },
  'UBL-CR-435': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-435/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans PaymentMandate MandateTypeCode',
    severity: 'warning',
  },
  'UBL-CR-436': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-436/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate MaximumPaymentInstructionsNumeric',
    severity: 'warning',
  },
  'UBL-CR-437': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-437/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans PaymentMandate MaximumPaidAmount',
    severity: 'warning',
  },
  'UBL-CR-438': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-438/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans PaymentMandate SignatureID',
    severity: 'warning',
  },
  'UBL-CR-439': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-439/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans PaymentMandate PayerParty',
    severity: 'warning',
  },
  'UBL-CR-440': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-440/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount Name',
    severity: 'warning',
  },
  'UBL-CR-441': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-441/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount AliasName',
    severity: 'warning',
  },
  'UBL-CR-442': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-442/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount AccountTypeCode',
    severity: 'warning',
  },
  'UBL-CR-443': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-443/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount AccountFormatCode',
    severity: 'warning',
  },
  'UBL-CR-444': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-444/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-445': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-445/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount PaymentNote',
    severity: 'warning',
  },
  'UBL-CR-446': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-446/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount FinancialInstitutionBranch',
    severity: 'warning',
  },
  'UBL-CR-447': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-447/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PayerFinancialAccount Country',
    severity: 'warning',
  },
  'UBL-CR-448': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-448/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans PaymentMandate ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-449': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-449/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the PaymentMeans PaymentMandate PaymentReversalPeriod',
    severity: 'warning',
  },
  'UBL-CR-450': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-450/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans PaymentMandate Clause',
    severity: 'warning',
  },
  'UBL-CR-451': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-451/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans TradeFinancing',
    severity: 'warning',
  },
  'UBL-CR-452': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-452/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms ID',
    severity: 'warning',
  },
  'UBL-CR-453': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-453/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms PaymentMeansID',
    severity: 'warning',
  },
  'UBL-CR-454': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-454/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms PrepaidPaymentReferenceID',
    severity: 'warning',
  },
  'UBL-CR-455': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-455/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms ReferenceEventCode',
    severity: 'warning',
  },
  'UBL-CR-456': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-456/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms SettlementDiscountPercent',
    severity: 'warning',
  },
  'UBL-CR-457': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-457/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms PenaltySurchargePercent',
    severity: 'warning',
  },
  'UBL-CR-458': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-458/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms PaymentPercent',
    severity: 'warning',
  },
  'UBL-CR-459': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-459/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms Amount',
    severity: 'warning',
  },
  'UBL-CR-460': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-460/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms SettlementDiscountAmount',
    severity: 'warning',
  },
  'UBL-CR-461': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-461/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms PenaltyAmount',
    severity: 'warning',
  },
  'UBL-CR-462': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-462/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms PaymentTermsDetailsURI',
    severity: 'warning',
  },
  'UBL-CR-463': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-463/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms PaymentDueDate',
    severity: 'warning',
  },
  'UBL-CR-464': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-464/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms InstallmentDueDate',
    severity: 'warning',
  },
  'UBL-CR-465': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-465/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms InvoicingPartyReference',
    severity: 'warning',
  },
  'UBL-CR-466': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-466/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms SettlementPeriod',
    severity: 'warning',
  },
  'UBL-CR-467': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-467/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms PenaltyPeriod',
    severity: 'warning',
  },
  'UBL-CR-468': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-468/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms ExchangeRate',
    severity: 'warning',
  },
  'UBL-CR-469': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-469/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentTerms ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-470': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-470/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PrepaidPayment',
    severity: 'warning',
  },
  'UBL-CR-471': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-471/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge ID',
    severity: 'warning',
  },
  'UBL-CR-472': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-472/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge PrepaidIndicator',
    severity: 'warning',
  },
  'UBL-CR-473': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-473/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge SequenceNumeric',
    severity: 'warning',
  },
  'UBL-CR-474': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-474/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge AccountingCostCode',
    severity: 'warning',
  },
  'UBL-CR-475': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-475/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge AccountingCost',
    severity: 'warning',
  },
  'UBL-CR-476': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-476/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-477': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-477/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory Name',
    severity: 'warning',
  },
  'UBL-CR-478': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-478/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory BaseUnitMeasure',
    severity: 'warning',
  },
  'UBL-CR-479': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-479/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-480': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-480/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AllowanceCharge TaxCategory TaxExemptionReasonCode',
    severity: 'warning',
  },
  'UBL-CR-481': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-481/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory TaxExemptionReason',
    severity: 'warning',
  },
  'UBL-CR-482': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-482/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory TierRange',
    severity: 'warning',
  },
  'UBL-CR-483': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-483/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory TierRatePercent',
    severity: 'warning',
  },
  'UBL-CR-484': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-484/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge TaxCategory TaxScheme Name',
    severity: 'warning',
  },
  'UBL-CR-485': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-485/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AllowanceCharge TaxCategory TaxScheme TaxTypeCode',
    severity: 'warning',
  },
  'UBL-CR-486': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-486/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AllowanceCharge TaxCategory TaxScheme CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-487': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-487/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the AllowanceCharge TaxCategory TaxScheme JurisdictionRegionAddress',
    severity: 'warning',
  },
  'UBL-CR-488': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-488/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge TaxTotal',
    severity: 'warning',
  },
  'UBL-CR-489': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-489/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceCharge PaymentMeans',
    severity: 'warning',
  },
  'UBL-CR-490': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-490/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxExchangeRate',
    severity: 'warning',
  },
  'UBL-CR-491': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-491/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PricingExchangeRate',
    severity: 'warning',
  },
  'UBL-CR-492': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-492/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentExchangeRate',
    severity: 'warning',
  },
  'UBL-CR-493': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-493/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentAlternativeExchangeRate',
    severity: 'warning',
  },
  'UBL-CR-494': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-494/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxTotal RoundingAmount',
    severity: 'warning',
  },
  'UBL-CR-495': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-495/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxTotal TaxEvidenceIndicator',
    severity: 'warning',
  },
  'UBL-CR-496': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-496/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxTotal TaxIncludedIndicator',
    severity: 'warning',
  },
  'UBL-CR-497': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-497/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal CalulationSequenceNumeric',
    severity: 'warning',
  },
  'UBL-CR-498': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-498/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxTotal TaxSubtotal TransactionCurrencyTaxAmount',
    severity: 'warning',
  },
  'UBL-CR-499': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-499/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal Percent',
    severity: 'warning',
  },
  'UBL-CR-500': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-500/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal BaseUnitMeasure',
    severity: 'warning',
  },
  'UBL-CR-501': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-501/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-502': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-502/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal TierRange',
    severity: 'warning',
  },
  'UBL-CR-503': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-503/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal TierRatePercent',
    severity: 'warning',
  },
  'UBL-CR-504': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-504/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory Name',
    severity: 'warning',
  },
  'UBL-CR-505': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-505/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory BaseUnitMeasure',
    severity: 'warning',
  },
  'UBL-CR-506': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-506/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-507': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-507/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory TierRange',
    severity: 'warning',
  },
  'UBL-CR-508': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-508/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory TierRatePercent',
    severity: 'warning',
  },
  'UBL-CR-509': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-509/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory TaxScheme Name',
    severity: 'warning',
  },
  'UBL-CR-510': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-510/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory TaxScheme TaxTypeCode',
    severity: 'warning',
  },
  'UBL-CR-511': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-511/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory TaxScheme CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-512': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-512/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the TaxTotal TaxSubtotal TaxCategory TaxScheme JurisdictionRegionAddress',
    severity: 'warning',
  },
  'UBL-CR-513': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-513/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the WithholdingTaxTotal',
    severity: 'warning',
  },
  'UBL-CR-514': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-514/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the LegalMonetaryTotal PayableAlternativeAmount',
    severity: 'warning',
  },
  'UBL-CR-515': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-515/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine UUID',
    severity: 'warning',
  },
  'UBL-CR-516': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-516/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine TaxPointDate',
    severity: 'warning',
  },
  'UBL-CR-517': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-517/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine AccountingCostCode',
    severity: 'warning',
  },
  'UBL-CR-518': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-518/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine PaymentPurposeCode',
    severity: 'warning',
  },
  'UBL-CR-519': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-519/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine FreeOfChargeIndicator',
    severity: 'warning',
  },
  'UBL-CR-520': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-520/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine InvoicePeriod StartTime',
    severity: 'warning',
  },
  'UBL-CR-521': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-521/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine InvoicePeriod EndTime',
    severity: 'warning',
  },
  'UBL-CR-522': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-522/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine InvoicePeriod DurationMeasure',
    severity: 'warning',
  },
  'UBL-CR-523': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-523/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine InvoicePeriod DescriptionCode',
    severity: 'warning',
  },
  'UBL-CR-524': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-524/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine InvoicePeriod Description',
    severity: 'warning',
  },
  'UBL-CR-525': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-525/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine OrderLineReference SalesOrderLineID',
    severity: 'warning',
  },
  'UBL-CR-526': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-526/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine OrderLineReference UUID',
    severity: 'warning',
  },
  'UBL-CR-527': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-527/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine OrderLineReference LineStatusCode',
    severity: 'warning',
  },
  'UBL-CR-528': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-528/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine OrderLineReference OrderReference',
    severity: 'warning',
  },
  'UBL-CR-529': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-529/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DespatchLineReference',
    severity: 'warning',
  },
  'UBL-CR-530': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-530/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine ReceiptLineReference',
    severity: 'warning',
  },
  'UBL-CR-531': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-531/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine BillingReference',
    severity: 'warning',
  },
  'UBL-CR-532': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-532/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference CopyIndicator',
    severity: 'warning',
  },
  'UBL-CR-533': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-533/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference UUID',
    severity: 'warning',
  },
  'UBL-CR-534': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-534/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference IssueDate',
    severity: 'warning',
  },
  'UBL-CR-535': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-535/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference IssueTime',
    severity: 'warning',
  },
  'UBL-CR-537': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-537/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference DocumentType',
    severity: 'warning',
  },
  'UBL-CR-538': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-538/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference Xpath',
    severity: 'warning',
  },
  'UBL-CR-539': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-539/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference LanguageID',
    severity: 'warning',
  },
  'UBL-CR-540': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-540/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference LocaleCode',
    severity: 'warning',
  },
  'UBL-CR-541': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-541/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference VersionID',
    severity: 'warning',
  },
  'UBL-CR-542': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-542/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine DocumentReference DocumentStatusCode',
    severity: 'warning',
  },
  'UBL-CR-543': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-543/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine DocumentReference DocumentDescription',
    severity: 'warning',
  },
  'UBL-CR-544': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-544/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference Attachment',
    severity: 'warning',
  },
  'UBL-CR-545': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-545/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-546': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-546/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DocumentReference IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-547': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-547/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine DocumentReference ResultOfVerification',
    severity: 'warning',
  },
  'UBL-CR-548': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-548/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine PricingReference',
    severity: 'warning',
  },
  'UBL-CR-549': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-549/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine OriginatorParty',
    severity: 'warning',
  },
  'UBL-CR-550': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-550/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Delivery',
    severity: 'warning',
  },
  'UBL-CR-551': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-551/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine PaymentTerms',
    severity: 'warning',
  },
  'UBL-CR-552': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-552/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge ID',
    severity: 'warning',
  },
  'UBL-CR-553': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-553/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge PrepaidIndicator',
    severity: 'warning',
  },
  'UBL-CR-554': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-554/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge SequenceNumeric',
    severity: 'warning',
  },
  'UBL-CR-555': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-555/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge AccountingCostCode',
    severity: 'warning',
  },
  'UBL-CR-556': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-556/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge AccountingCost',
    severity: 'warning',
  },
  'UBL-CR-557': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-557/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-558': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-558/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge TaxCategory',
    severity: 'warning',
  },
  'UBL-CR-559': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-559/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge TaxTotal',
    severity: 'warning',
  },
  'UBL-CR-560': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-560/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine AllowanceCharge PaymentMeans',
    severity: 'warning',
  },
  'UBL-CR-561': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-561/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine TaxTotal',
    severity: 'warning',
  },
  'UBL-CR-562': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-562/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine WithholdingTaxTotal',
    severity: 'warning',
  },
  'UBL-CR-563': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-563/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item PackQuantity',
    severity: 'warning',
  },
  'UBL-CR-564': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-564/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item PackSizeNumeric',
    severity: 'warning',
  },
  'UBL-CR-565': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-565/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item CatalogueIndicator',
    severity: 'warning',
  },
  'UBL-CR-566': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-566/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item HazardousRiskIndicator',
    severity: 'warning',
  },
  'UBL-CR-567': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-567/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item AdditionalInformation',
    severity: 'warning',
  },
  'UBL-CR-568': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-568/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item Keyword',
    severity: 'warning',
  },
  'UBL-CR-569': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-569/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item BrandName',
    severity: 'warning',
  },
  'UBL-CR-570': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-570/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item ModelName',
    severity: 'warning',
  },
  'UBL-CR-571': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-571/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item BuyersItemIdentification ExtendedID',
    severity: 'warning',
  },
  'UBL-CR-572': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-572/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item BuyersItemIdentification BarcodeSymbologyID',
    severity: 'warning',
  },
  'UBL-CR-573': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-573/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item BuyersItemIdentification PhysicalAttribute',
    severity: 'warning',
  },
  'UBL-CR-574': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-574/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item BuyersItemIdentification MeasurementDimension',
    severity: 'warning',
  },
  'UBL-CR-575': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-575/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item BuyersItemIdentification IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-576': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-576/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item SellersItemIdentification ExtendedID',
    severity: 'warning',
  },
  'UBL-CR-577': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-577/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item SellersItemIdentification BarcodeSymbologyID',
    severity: 'warning',
  },
  'UBL-CR-578': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-578/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item SellersItemIdentification PhysicalAttribute',
    severity: 'warning',
  },
  'UBL-CR-579': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-579/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item SellersItemIdentification MeasurementDimension',
    severity: 'warning',
  },
  'UBL-CR-580': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-580/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item SellersItemIdentification IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-581': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-581/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item ManufacturersItemIdentification',
    severity: 'warning',
  },
  'UBL-CR-582': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-582/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item StandardItemIdentification ExtendedID',
    severity: 'warning',
  },
  'UBL-CR-583': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-583/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item StandardItemIdentification BarcodeSymbologyID',
    severity: 'warning',
  },
  'UBL-CR-584': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-584/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item StandardItemIdentification PhysicalAttribute',
    severity: 'warning',
  },
  'UBL-CR-585': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-585/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item StandardItemIdentification MeasurementDimension',
    severity: 'warning',
  },
  'UBL-CR-586': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-586/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item StandardItemIdentification IssuerParty',
    severity: 'warning',
  },
  'UBL-CR-587': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-587/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item CatalogueItemIdentification',
    severity: 'warning',
  },
  'UBL-CR-588': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-588/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item AdditionalItemIdentification',
    severity: 'warning',
  },
  'UBL-CR-589': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-589/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item CatalogueDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-590': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-590/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item ItemSpecificationDocumentReference',
    severity: 'warning',
  },
  'UBL-CR-591': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-591/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item OriginCountry Name',
    severity: 'warning',
  },
  'UBL-CR-592': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-592/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item CommodityClassification NatureCode',
    severity: 'warning',
  },
  'UBL-CR-593': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-593/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item CommodityClassification CargoTypeCode',
    severity: 'warning',
  },
  'UBL-CR-594': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-594/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item CommodityClassification CommodityCode',
    severity: 'warning',
  },
  'UBL-CR-595': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-595/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item TransactionConditions',
    severity: 'warning',
  },
  'UBL-CR-596': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-596/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item HazardousItem',
    severity: 'warning',
  },
  'UBL-CR-597': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-597/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory Name',
    severity: 'warning',
  },
  'UBL-CR-598': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-598/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory BaseUnitMeasure',
    severity: 'warning',
  },
  'UBL-CR-599': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-599/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-600': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-600/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TaxExemptionReasonCode',
    severity: 'warning',
  },
  'UBL-CR-601': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-601/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TaxExemptionReason',
    severity: 'warning',
  },
  'UBL-CR-602': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-602/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TierRange',
    severity: 'warning',
  },
  'UBL-CR-603': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-603/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TierRatePercent',
    severity: 'warning',
  },
  'UBL-CR-604': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-604/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TaxScheme Name',
    severity: 'warning',
  },
  'UBL-CR-605': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-605/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TaxScheme TaxTypeCode',
    severity: 'warning',
  },
  'UBL-CR-606': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-606/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TaxScheme CurrencyCode',
    severity: 'warning',
  },
  'UBL-CR-607': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-607/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item ClassifiedTaxCategory TaxScheme JurisdictionRegionAddress',
    severity: 'warning',
  },
  'UBL-CR-608': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-608/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ID',
    severity: 'warning',
  },
  'UBL-CR-609': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-609/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty NameCode',
    severity: 'warning',
  },
  'UBL-CR-610': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-610/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty TestMethod',
    severity: 'warning',
  },
  'UBL-CR-611': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-611/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ValueQuantity',
    severity: 'warning',
  },
  'UBL-CR-612': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-612/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ValueQualifier',
    severity: 'warning',
  },
  'UBL-CR-613': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-613/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ImportanceCode',
    severity: 'warning',
  },
  'UBL-CR-614': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-614/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ListValue',
    severity: 'warning',
  },
  'UBL-CR-615': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-615/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty UsabilityPeriod',
    severity: 'warning',
  },
  'UBL-CR-616': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-616/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ItemPropertyGroup',
    severity: 'warning',
  },
  'UBL-CR-617': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-617/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty RangeDimension',
    severity: 'warning',
  },
  'UBL-CR-618': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-618/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item AdditionalItemProperty ItemPropertyRange',
    severity: 'warning',
  },
  'UBL-CR-619': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-619/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item ManufacturerParty',
    severity: 'warning',
  },
  'UBL-CR-620': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-620/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item InformationContentProviderParty',
    severity: 'warning',
  },
  'UBL-CR-621': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-621/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item OriginAddress',
    severity: 'warning',
  },
  'UBL-CR-622': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-622/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item ItemInstance',
    severity: 'warning',
  },
  'UBL-CR-623': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-623/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item Certificate',
    severity: 'warning',
  },
  'UBL-CR-624': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-624/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item Dimension',
    severity: 'warning',
  },
  'UBL-CR-625': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-625/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item Price PriceChangeReason',
    severity: 'warning',
  },
  'UBL-CR-626': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-626/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item Price PriceTypeCode',
    severity: 'warning',
  },
  'UBL-CR-627': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-627/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item Price PriceType',
    severity: 'warning',
  },
  'UBL-CR-628': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-628/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item Price OrderableUnitFactorRate',
    severity: 'warning',
  },
  'UBL-CR-629': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-629/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item Price ValidityPeriod',
    severity: 'warning',
  },
  'UBL-CR-630': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-630/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item Price PriceList',
    severity: 'warning',
  },
  'UBL-CR-632': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-632/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge ID',
    severity: 'warning',
  },
  'UBL-CR-633': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-633/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge AllowanceChargeReasonCode',
    severity: 'warning',
  },
  'UBL-CR-634': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-634/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge AllowanceChargeReason',
    severity: 'warning',
  },
  'UBL-CR-635': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-635/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge MultiplierFactorNumeric',
    severity: 'warning',
  },
  'UBL-CR-636': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-636/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge PrepaidIndicator',
    severity: 'warning',
  },
  'UBL-CR-637': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-637/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge SequenceNumeric',
    severity: 'warning',
  },
  'UBL-CR-638': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-638/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge AccountingCostCode',
    severity: 'warning',
  },
  'UBL-CR-639': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-639/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge AccountingCost',
    severity: 'warning',
  },
  'UBL-CR-640': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-640/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge PerUnitAmount',
    severity: 'warning',
  },
  'UBL-CR-641': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-641/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge TaxCategory',
    severity: 'warning',
  },
  'UBL-CR-642': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-642/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge TaxTotal',
    severity: 'warning',
  },
  'UBL-CR-643': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-643/',
    family: 'UBL-CR',
    message:
      'A UBL invoice should not include the InvoiceLine Item Price AllowanceCharge PaymentMeans',
    severity: 'warning',
  },
  'UBL-CR-644': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-644/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine Item Price PricingExchangeRate',
    severity: 'warning',
  },
  'UBL-CR-645': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-645/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine DeliveryTerms',
    severity: 'warning',
  },
  'UBL-CR-646': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-646/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine SubInvoiceLine',
    severity: 'warning',
  },
  'UBL-CR-647': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-647/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceLine ItemPriceExtension',
    severity: 'warning',
  },
  'UBL-CR-648': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-648/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the CustomizationID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-649': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-649/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ProfileID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-650': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-650/',
    family: 'UBL-CR',
    message: 'A UBL invoice shall not include the Invoice ID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-651': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-651/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the SalesOrderID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-652': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-652/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PartyTaxScheme CompanyID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-653': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-653/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-654': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-654/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayeeFinancialAccount scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-655': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-655/',
    family: 'UBL-CR',
    message: 'A UBL invoice shall not include the FinancialInstitutionBranch ID scheme identifier',
    severity: 'warning',
  },
  'UBL-CR-656': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-656/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the InvoiceTypeCode listID',
    severity: 'warning',
  },
  'UBL-CR-657': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-657/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the DocumentCurrencyCode listID',
    severity: 'warning',
  },
  'UBL-CR-658': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-658/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxCurrencyCode listID',
    severity: 'warning',
  },
  'UBL-CR-659': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-659/',
    family: 'UBL-CR',
    message:
      'A UBL invoice shall not include the AdditionalDocumentReference DocumentTypeCode listID',
    severity: 'warning',
  },
  'UBL-CR-660': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-660/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Country Identification code listID',
    severity: 'warning',
  },
  'UBL-CR-661': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-661/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeansCode listID',
    severity: 'warning',
  },
  'UBL-CR-662': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-662/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the AllowanceChargeReasonCode listID',
    severity: 'warning',
  },
  'UBL-CR-663': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-663/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the unitCodeListID',
    severity: 'warning',
  },
  'UBL-CR-664': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-664/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the FinancialInstitutionBranch FinancialInstitution',
    severity: 'warning',
  },
  'UBL-CR-665': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-665/',
    family: 'UBL-CR',
    message:
      "A UBL invoice should not include the AdditionalDocumentReference ID schemeID unless the DocumentTypeCode equals '130'",
    severity: 'warning',
  },
  'UBL-CR-666': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-666/',
    family: 'UBL-CR',
    message:
      'A UBL invoice shall not include an AdditionalDocumentReference simultaneously referring an Invoice Object Identifier and an Attachment',
    severity: 'fatal',
  },
  'UBL-CR-667': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-667/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include a Buyer Item Identification schemeID',
    severity: 'warning',
  },
  'UBL-CR-668': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-668/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include a Sellers Item Identification schemeID',
    severity: 'warning',
  },
  'UBL-CR-669': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-669/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include a Price Allowance Reason Code',
    severity: 'warning',
  },
  'UBL-CR-670': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-670/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include a Price Allowance Reason',
    severity: 'warning',
  },
  'UBL-CR-671': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-671/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include a Price Allowance Multiplier Factor',
    severity: 'warning',
  },
  'UBL-CR-672': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-672/',
    family: 'UBL-CR',
    message: 'A UBL credit note should not include the CreditNoteTypeCode listID',
    severity: 'warning',
  },
  'UBL-CR-673': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-673/',
    family: 'UBL-CR',
    message:
      'A UBL invoice shall not include an AdditionalDocumentReference simultaneously referring an Invoice Object Identifier and an Document Description',
    severity: 'fatal',
  },
  'UBL-CR-674': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-674/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PrimaryAccountNumber schemeID',
    severity: 'warning',
  },
  'UBL-CR-675': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-675/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the NetworkID schemeID',
    severity: 'warning',
  },
  'UBL-CR-676': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-676/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMandate/ID schemeID',
    severity: 'warning',
  },
  'UBL-CR-677': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-677/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PayerFinancialAccount/ID schemeID',
    severity: 'warning',
  },
  'UBL-CR-678': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-678/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the TaxCategory/ID schemeID',
    severity: 'warning',
  },
  'UBL-CR-679': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-679/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the ClassifiedTaxCategory/ID schemeID',
    severity: 'warning',
  },
  'UBL-CR-680': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-680/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans/PayerFinancialAccount',
    severity: 'warning',
  },
  'UBL-CR-681': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-681/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the PaymentMeans InstructionNote',
    severity: 'warning',
  },
  'UBL-CR-682': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-CR-682/',
    family: 'UBL-CR',
    message: 'A UBL invoice should not include the Delivery DeliveryAddress',
    severity: 'warning',
  },
  'UBL-DT-08': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-08/',
    family: 'UBL-DT',
    message: 'Scheme name attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-09': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-09/',
    family: 'UBL-DT',
    message: 'Scheme agency name attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-10': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-10/',
    family: 'UBL-DT',
    message: 'Scheme data uri attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-11': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-11/',
    family: 'UBL-DT',
    message: 'Scheme uri attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-12': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-12/',
    family: 'UBL-DT',
    message: 'Format attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-13': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-13/',
    family: 'UBL-DT',
    message: 'Unit code list identifier attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-14': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-14/',
    family: 'UBL-DT',
    message: 'Unit code list agency identifier attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-15': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-15/',
    family: 'UBL-DT',
    message: 'Unit code list agency name attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-16': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-16/',
    family: 'UBL-DT',
    message: 'List agency name attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-17': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-17/',
    family: 'UBL-DT',
    message: 'List name attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-18': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-18/',
    family: 'UBL-DT',
    message: 'Name attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-19': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-19/',
    family: 'UBL-DT',
    message: 'Language identifier attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-20': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-20/',
    family: 'UBL-DT',
    message: 'List uri attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-21': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-21/',
    family: 'UBL-DT',
    message: 'List scheme uri attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-22': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-22/',
    family: 'UBL-DT',
    message: 'Language local identifier attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-23': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-23/',
    family: 'UBL-DT',
    message: 'Uri attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-24': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-24/',
    family: 'UBL-DT',
    message: 'Currency code list version id should not be present',
    severity: 'warning',
  },
  'UBL-DT-25': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-25/',
    family: 'UBL-DT',
    message: 'CharacterSetCode attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-26': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-26/',
    family: 'UBL-DT',
    message: 'EncodingCode attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-27': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-27/',
    family: 'UBL-DT',
    message: 'Scheme Agency ID attribute should not be present',
    severity: 'warning',
  },
  'UBL-DT-28': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-DT-28/',
    family: 'UBL-DT',
    message: 'List Agency ID attribute should not be present',
    severity: 'warning',
  },
  'UBL-SR-01': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-01/',
    family: 'UBL-SR',
    message: 'Contract identifier shall occur maximum once.',
    severity: 'fatal',
  },
  'UBL-SR-02': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-02/',
    family: 'UBL-SR',
    message: 'Receive advice identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-03': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-03/',
    family: 'UBL-SR',
    message: 'Despatch advice identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-05': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-05/',
    family: 'UBL-SR',
    message: 'Payment terms shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-06': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-06/',
    family: 'UBL-SR',
    message: 'Preceding invoice reference shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-08': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-08/',
    family: 'UBL-SR',
    message: 'Invoice period shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-09': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-09/',
    family: 'UBL-SR',
    message: 'Seller name shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-10': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-10/',
    family: 'UBL-SR',
    message: 'Seller trader name shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-11': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-11/',
    family: 'UBL-SR',
    message: 'Seller legal registration identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-14': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-14/',
    family: 'UBL-SR',
    message: 'Seller additional legal information shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-15': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-15/',
    family: 'UBL-SR',
    message: 'Buyer name shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-16': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-16/',
    family: 'UBL-SR',
    message: 'Buyer identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-17': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-17/',
    family: 'UBL-SR',
    message: 'Buyer legal registration identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-18': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-18/',
    family: 'UBL-SR',
    message: 'Buyer VAT identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-22': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-22/',
    family: 'UBL-SR',
    message:
      'Seller tax representative name shall occur maximum once, if the Seller has a tax representative',
    severity: 'fatal',
  },
  'UBL-SR-23': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-23/',
    family: 'UBL-SR',
    message:
      'Seller tax representative VAT identifier shall occur maximum once, if the Seller has a tax representative',
    severity: 'fatal',
  },
  'UBL-SR-24': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-24/',
    family: 'UBL-SR',
    message: 'Deliver to information shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-25': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-25/',
    family: 'UBL-SR',
    message: 'Deliver to party name shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-26': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-26/',
    family: 'UBL-SR',
    message: 'Payment reference shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-27': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-27/',
    family: 'UBL-SR',
    message: 'Payment means text shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-28': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-28/',
    family: 'UBL-SR',
    message: 'Mandate reference identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-30': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-30/',
    family: 'UBL-SR',
    message: 'Document level allowance reason shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-31': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-31/',
    family: 'UBL-SR',
    message: 'Document level charge reason shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-32': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-32/',
    family: 'UBL-SR',
    message: 'VAT exemption reason text shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-33': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-33/',
    family: 'UBL-SR',
    message: 'Supporting document description shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-34': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-34/',
    family: 'UBL-SR',
    message: 'Invoice line note shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-35': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-35/',
    family: 'UBL-SR',
    message: 'Referenced purchase order line identifier shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-36': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-36/',
    family: 'UBL-SR',
    message: 'Invoice line period shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-37': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-37/',
    family: 'UBL-SR',
    message: 'Item price discount shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-39': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-39/',
    family: 'UBL-SR',
    message: 'Project reference shall occur maximum once.',
    severity: 'fatal',
  },
  'UBL-SR-40': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-40/',
    family: 'UBL-SR',
    message: 'Buyer trade name shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-42': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-42/',
    family: 'UBL-SR',
    message: 'Party tax scheme shall occur maximum twice in accounting supplier party',
    severity: 'fatal',
  },
  'UBL-SR-45': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-45/',
    family: 'UBL-SR',
    message: 'Due Date shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-46': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-46/',
    family: 'UBL-SR',
    message: 'Payment means text shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-48': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-48/',
    family: 'UBL-SR',
    message: 'Invoice lines shall have one and only one classified tax category.',
    severity: 'fatal',
  },
  'UBL-SR-49': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-49/',
    family: 'UBL-SR',
    message: 'Value tax point date shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-50': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-50/',
    family: 'UBL-SR',
    message: 'Item description shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-51': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-51/',
    family: 'UBL-SR',
    message: 'An address can only have one third line.',
    severity: 'fatal',
  },
  'UBL-SR-52': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-52/',
    family: 'UBL-SR',
    message: 'Document reference shall occur maximum once',
    severity: 'fatal',
  },
  'UBL-SR-54': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-54/',
    family: 'UBL-SR',
    message: 'An Invoice shall contain maximum one Payment Card account (BG-18).',
    severity: 'fatal',
  },
  'UBL-SR-55': {
    bt: [],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-55/',
    family: 'UBL-SR',
    message: 'An Invoice shall contain maximum one Payment Mandate (BG-19).',
    severity: 'fatal',
  },
  'UBL-SR-56': {
    bt: ['BT-17'],
    docsUrl: 'https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/UBL-SR-56/',
    family: 'UBL-SR',
    message:
      'An Invoice shall contain maximum one Originator document reference identifier (BT-17).',
    severity: 'fatal',
  },
};
