// Expanded lessons follow the existing Phase 01 workbook contract.
const practiceRefs=["https://www.rfc-editor.org/rfc/rfc826","https://www.rfc-editor.org/rfc/rfc4632","https://www.wireshark.org/docs/dfref/d/dns.html","https://www.rfc-editor.org/rfc/rfc1035","https://www.wireshark.org/docs/wsug_html_chunked/ChAdvTimeDisplayFormatsSection.html","https://docs.zeek.org/en/current/logs/dns.html","https://docs.suricata.io/en/latest/rules/dns-keywords.html","https://www.rfc-editor.org/rfc/rfc9110","https://www.gnu.org/software/bash/manual/html_node/Pipelines.html","https://www.gnu.org/software/gawk/manual/html_node/Fields.html","https://docs.python.org/3/library/csv.html","https://docs.python.org/3/library/datetime.html","https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/import-csv","https://docs.python.org/3/library/unittest.html"]
const practiceSource=String.raw`@How does a frame reach the right computer?|Host A → switch → Host B|Network model
Two PCs are connected to one switch. Neither has a default gateway. A student expects all communication to fail. Test the prediction by separating the decision a host makes about its next hop from the way a switch forwards a frame. The first question is whether the destination is on the same local link.
An IPv4 address identifies a logical endpoint. An Ethernet address identifies a link-layer interface. On a directly connected subnet a sender needs the destination interface address before it can build an ordinary unicast frame. Address Resolution Protocol, or ARP, supplies that association. The simulated exchange starts with an empty neighbor cache.
## Two different tables
A host keeps a neighbor table that associates a local IP with a hardware address. A switch learns source hardware addresses and the ports on which it observed them. The switch can forward a frame without knowing the name of the application. An entry in one table does not imply the other table contains an equivalent entry.
::Map
PC A  192.0.2.10 /24     MAC 02:00:00:00:00:01
             | port 1
          [switch]
             | port 2
PC B  192.0.2.53 /24     MAC 02:00:00:00:00:02
::
~Place the hosts~hosts~A .10/24    B .53/24    gateway none~Compare the first three octets. With this mask both endpoints belong to 192.0.2.0/24. The source selects its local interface. A gateway would be necessary for a different network in this topology.
~Inspect the initial cache~neighbors~A: no entry for .53~An empty cache means the association has not been learned or retained. It does not show that the target is down. Predict which part of the next message can already be filled in.
~Observe resolution~request~A → ff:ff:ff:ff:ff:ff   Who has 192.0.2.53?~A knows the target IP but lacks its Ethernet address. This request is delivered throughout the local broadcast domain. The switch learns the source address on port 1 while forwarding it.
~Follow the reply~reply~B → A   192.0.2.53 is 02:00:00:00:00:02~B recognizes its address and replies to A. Now the switch can learn the source on port 2. A can store the association and build a frame addressed to B.
~Trace the first delivery~deliver~A → switch port 1 → port 2 → B~The destination MAC selects a switch forwarding entry. The destination IP remains .53. The switch is a forwarding device in this model, not an additional IP hop.
~Repeat the delivery~repeat~Unicast delivery using the cached association~The second exchange can avoid ARP while the neighbor entry is usable. If an entry expires, a later delivery may need another resolution exchange. A missing request in a short trace is therefore inconclusive.
## Reproduce in Packet Tracer
Use the two PCs and switch described in setup. Under Desktop, IP Configuration, assign 192.0.2.10 and 192.0.2.53 with mask 255.255.255.0. Leave the gateway blank. In Simulation select Add Simple PDU and choose A then B. Step through the event list with Capture/Forward. Separate the address resolution events from the ICMP exchange. Repeat after convergence. This exercise is entirely inside the simulator. The downloadable DNS file is a different observation and contains no ARP frames.
!Draw both tables after the first exchange. Predict what changes if only the host cache expires. Include the difference between resolving a neighbor and getting a reply from an application.~A associates .53 with the address ending 02. The switch associates that address with port 2. If A forgets the association it may resolve again even if the switch still remembers port 2. None of these facts establish that a website works.
?Which address does the switch normally learn from?~Source MAC~Destination IP~Source port number~A frame arriving on a port identifies its source interface.
?Which device keeps the IP-to-MAC association here?~The sending host~The cable~The DNS record~The host looks up a local next hop before transmission.
?Which exchange may disappear on a repeat?~ARP request~All data frames~Every reply~The host may reuse its neighbor entry.
?Both hosts are in one /24. Is a gateway required here?~No~Always~Only on the first frame~Both are directly connected in the model.
@Where does the local network end?|Address → mask → prefix → next hop|Network model
Two machines can be plugged into the same switch while their operating systems treat them as members of different IP networks. In this experiment the cables stay fixed. Only the addressing changes. Your task is to predict the result before changing the simulator.
A prefix length counts the bits used to identify a network. IPv4 has 32 bits. A /26 leaves six variable bits. Six binary choices give 64 different endings in each block. This is the size of the block, not the number of ordinary endpoint addresses. In a conventional /26 the first value identifies the network and the last is its directed broadcast address.
## Derive the mask
The first 24 bits give three full octets of 255. The next two positions contribute 128 and 64, so the final mask octet is 192. An address belongs to the block determined by those two leading bits. You can work on paper by dividing the last octet by 64, discarding the remainder, and multiplying by 64.
::Map
00xxxxxx   .0   to .63    network .0
01xxxxxx   .64  to .127   network .64
10xxxxxx   .128 to .191   network .128
11xxxxxx   .192 to .255   network .192
::
~Read the prefix~mask 26~255.255.255.192 · 64 addresses per block~Subtract 26 from 32 to obtain the six host bits. The increment in the last octet is also 256 minus 192. Checking both calculations helps catch a misplaced boundary.
~Place the source~address 10~192.0.2.0/26 · hosts .1 through .62~The low six bits represent the host portion. The source belongs to the first block. Its local delivery decision uses its own configured mask.
~Place the original peer~address 53~192.0.2.0/26 · broadcast .63~The peer shares the source prefix. The source can resolve the peer directly. A successful exchange does not test a route beyond this network.
~Move the peer~address 70~192.0.2.64/26 · hosts .65 through .126~70 divided by 64 has integer part one. Multiplying back gives 64. The new peer belongs to a different block although only one decimal octet changed.
~Choose the next hop~route 10 70~Different prefixes · no route in the training model~A computer with no matching route and no default gateway cannot deliver this packet as configured. Adding another switch alone would leave the routing decision unchanged.
~Check the edge~address 63~192.0.2.63 · directed broadcast for the first /26~The last address is not an ordinary host in this example. The very next value, .64, is the following network identifier. The next conventional endpoint begins at .65.
## Change one variable
In Packet Tracer set both simulated hosts to mask 255.255.255.192. Compare .10 to .53 first. Leave the source and mask unchanged and move the destination to .70. Repeat the simulated delivery and note where the sequence stops. Restore .53 as a control. If even the control fails, check both masks, addresses and link readiness before interpreting the experiment.
A different mask on each host can produce asymmetric decisions. For instance, a source with /24 may regard .70 as local while the peer with /26 treats .10 as remote. That is why a good diagram labels both interfaces. It is also why a one-way observation alone cannot establish that the reply can return.
!Calculate the network, broadcast and ordinary host range for .126/26. Explain whether it can communicate locally with .65 and .129 in the training model.~.126 lies in 192.0.2.64/26. Its broadcast is .127 and host range is .65–.126. It shares a prefix with .65. Reaching .129 requires routing.
?How many host bits remain in /26?~6~26~8~IPv4 contains 32 bits in total.
?What is the final mask octet?~192~224~128~The leading bits are worth 128 and 64.
?Which address ends the first block?~.63~.64~.62~The inclusive range starts at zero and has 64 values.
?Which change supplies inter-network forwarding?~A configured router and routes~An extra switch alone~A larger DNS cache~Forwarding between these prefixes needs a network-layer path.
@What is inside a captured frame?|Ethernet → IPv4 → UDP → DNS|Packet viewer
A saved capture contains two records. A colleague calls the first one a DNS packet. Another calls it an Ethernet frame. Both are describing the same bytes at different layers. The goal is to identify exactly where each description applies and how the response can be paired with the request.
Encapsulation means a protocol carries the data of another protocol as its payload. The receiver reads the outer header to determine what follows. In our untagged example the Ethernet type indicates IPv4. The IPv4 Protocol field indicates UDP. The UDP header describes ports and length. Within its payload a DNS decoder can interpret a question.
## Read the byte ranges
The diagram uses zero-based offsets. There are no VLAN tags or IPv4 options in this synthetic sample. The capture omits the Ethernet frame check sequence. Do not copy these offsets to an unrelated capture without checking its header lengths first.
::Map
Bytes  0–13   Ethernet header             14
Bytes 14–33   IPv4 header                 20
Bytes 34–41   UDP header                   8
Bytes 42–67   DNS question message        26
                                          --
Captured bytes                             68
::
~Count the frames~frame~2 records · 68 bytes and 84 bytes~These are captured lengths. A capture can exclude physical-layer overhead or cut off part of a frame. Never infer total wire consumption from these two fields alone.
~Inspect Ethernet~eth.type == 0x0800~Frames 1 and 2 · IPv4~The type field identifies the protocol inside the link-layer frame. The MAC addresses describe local delivery. They are different identifiers from the IP addresses in the next header.
~Select the client~ip.src == 192.0.2.10~Frame 1 · .10 → .53~Source and destination describe direction. A reply reverses them in this example. If you filter on source alone you will hide the return traffic.
~Read transport selection~ip.proto == 17~Frames 1 and 2 · UDP~17 is the protocol number for UDP in the IPv4 header. It is not a port. A protocol number chooses a transport decoder, while a port distinguishes endpoints inside that transport.
~Identify the request~udp.dstport == 53~Frame 1 · 49152 → 53 · UDP length 34~UDP length includes its eight-byte header and the 26-byte DNS message. Add the twenty-byte IP header to get 54. Add Ethernet to recover 68. This cross-check ties the tree to the bytes.
~Identify the response~udp.srcport == 53~Frame 2 · 53 → 49152 · UDP length 50~The response contains sixteen extra bytes in this sample. The same client port, reversed endpoints and matching DNS identifier collectively support pairing. A port alone is insufficient to identify every application.
## Reproduce in Wireshark
Open dns.pcap and select frame 1. Expand Ethernet II, Internet Protocol Version 4, User Datagram Protocol and Domain Name System. Select a field and observe the highlighted bytes. Try each display filter separately, clearing the previous filter first. The workbook word frame is a presence filter. Compare the displayed count with the total capture count.
If an expected layer seems missing, first check whether the correct file and frame are selected. A display filter changes which records you see. It does not rewrite the capture file. Save a diagram of frame 2 with all four lengths.
!Reconcile the response size from its components. Include the two endpoint pairs and the reason a source-only filter hides the reply.~The response is 14 bytes of Ethernet, 20 of IPv4, 8 of UDP and 42 of DNS, giving 84. The request travels .10:49152 to .53:53 and the reply reverses them. Selecting source .10 excludes frame 2.
?Which layer carries port numbers here?~UDP~Ethernet~DNS question name~Both source and destination ports occur in the transport header.
?What does protocol number 17 select?~UDP~DNS record type A~An Ethernet address~The IPv4 protocol field chooses a transport.
?What is the request UDP length?~34 bytes~26 bytes~68 bytes~The UDP header adds eight bytes to the DNS payload.
?Which filter includes both directions?~udp.port == 53~udp.srcport == 53~udp.dstport == 53~A port comparison checks either endpoint in this filter.
@What did the resolver actually say?|Question → identifier → answer → cache|Packet viewer
A user types a name. The computer needs an address to pass to the next part of the connection process. This sample isolates the name lookup. It contains a single question and its response. You can establish what address was returned and how long the returned record was marked for caching. You cannot see what happened at the application afterward.
A client sends a question to a resolver. The resolver may consult stored information or other servers. The client-facing exchange does not reveal the resolver's internal path. A record returned quickly could be cached, but a short duration by itself does not prove a cache hit.
## Distinguish the three addresses
::Map
Requester 192.0.2.10
    → Resolver 192.0.2.53     Question: lab.test type A
    ← Resolver 192.0.2.53     Answer:   192.0.2.20
Destination named in the answer: 192.0.2.20
::
An A record associates a name with an IPv4 address. A different question type, AAAA, asks for an IPv6 address. The absence of that second query in this file tells us nothing about whether an IPv6 record exists elsewhere.
~Locate the question~dns.flags.response == 0~Frame 1 · lab.test · A · IN~The question includes a name, type and class. IN is the Internet class. Keeping the type next to the name prevents an IPv4 answer from being mistaken for an answer to every possible query.
~Pair the exchange~dns.id == 0x1234~Frames 1 and 2 · identifier 4660~The identifier is sixteen bits. The same value can occur again. Check endpoint addresses, ports and question together before associating messages.
~Identify the responder~dns.flags.response == 1~Frame 2 · source 192.0.2.53~The sender is the resolver. The address inside the answer can be entirely different. In this sample there is no captured packet sent by the address in the answer.
~Read the response code~dns.flags.rcode == 0~Response code 0 · no DNS error reported~Interpret the code on the response frame. A successful response code does not by itself promise a matching address. Inspect the answer section and requested type as well.
~Check the record~dns.a == 192.0.2.20~Frame 2 · one matching IPv4 address~The returned address is data in the DNS message. It is not the source of the reply. A separate application observation would be necessary to establish service behavior at that address.
~Read the lifetime~dns.resp.ttl == 60~Frame 2 · 60 seconds~The time to live describes a cache lifetime for this record. If a cache stores it at time zero, a simple countdown gives 35 seconds after 25 seconds. A cache may also evict it earlier.
## Compare two meanings of TTL
Open the response in Wireshark. Expand IPv4 and note the packet TTL of 64. Then expand DNS, Answers and the A record to see the record TTL of 60 seconds. The IP field limits packet forwarding. The DNS value describes caching. They belong to different layers and have different units.
For a second case, imagine the name is queried at 12:00:00 and a resolver returns this answer. Another lookup arrives at 12:00:45. A simple cache may reuse the record for up to fifteen more seconds. The original sixty seconds do not restart with every lookup. At 12:01:05 the original freshness interval has passed.
!Write a four-line lookup report with requester, responder, answer and cache lifetime. Explain what you would need to show that a web page opened.~.10 asked .53 for lab.test. The resolver returned .20 in an A record with TTL 60 seconds. A matching application request and response would be required to support a claim about page delivery.
?Which address sent the DNS response?~192.0.2.53~192.0.2.20~192.0.2.10~Read the response IP source separately from the answer field.
?Which record type asks for IPv6?~AAAA~A~MX~A and AAAA refer to different address families.
?How much of a 60-second lifetime remains after 25 seconds in a simple countdown?~35 seconds~60 seconds~25 seconds~Subtract elapsed time from the supplied lifetime.
?Which TTL is measured in seconds here?~DNS record TTL~IPv4 forwarding limit~UDP source port~Only the DNS record value describes cache freshness.
@How much delay did we actually observe?|Timestamp → difference → units → interpretation|Packet viewer
A DNS lookup appears to take 25 milliseconds. Does that mean the resolver spent 25 milliseconds processing it? A capture measures events at a particular observation point. The interval can include network transit in both directions, queueing and resolver processing. A single client-side capture cannot separate these components.
UDP carries discrete datagrams without a transport connection handshake. DNS can use other transports too, but this particular file contains only UDP. The request and response belong together because their application fields and endpoints agree. Treating every pair of adjacent packets as a transaction would give the wrong answer in a busy trace.
## Calculate before using a filter
::Map
Client observation             Resolver
0.000 s      request  --------->
                    transit and processing
0.025 s      response <---------
Difference = 0.025 s × 1000 = 25 ms
::
A millisecond is one thousandth of a second. A microsecond is one millionth. The supplied capture stores a difference of 25,000 microseconds. Divide by 1,000 for milliseconds and by 1,000,000 for seconds. Write the unit beside every number in a report.
~Check the transport~udp~2 displayed of 2 captured~Both messages are datagrams. The presence of a response is an observation about this exchange. It does not turn UDP into a guaranteed delivery mechanism.
~Read the first timestamp~frame.number == 1~Relative time 0.000000 s~Relative zero is the first captured frame here. It does not mean midnight. Switch the time display to seconds since the first packet to reproduce the value.
~Read the second timestamp~frame.number == 2~Relative time 0.025000 s~Subtract the first timestamp. In this example the first is zero. In a larger capture you must subtract the actual request time rather than using the response's absolute offset.
~Test a threshold~frame.time_relative > 0.020~Frame 2 only~The filter compares seconds. A threshold of 20 instead of 0.020 would mean twenty seconds. Check whether a surprising result comes from a unit mismatch.
~Ask about handshake evidence~tcp~0 displayed of 2 captured~A TCP display filter shows no frames. This answers a question about this file only. It cannot establish that the computer never used TCP before or after this sample.
~Return to the pair~dns.id == 0x1234~2 messages · observed interval 25 ms~Restore the query and response to the same view. With exactly two frames, time since the previous frame and the request interval happen to agree. With interleaved traffic those quantities often differ.
## Reproduce and challenge the result
In Wireshark choose View, Time Display Format, Seconds Since First Captured Packet. Compare the Time column before and after applying a filter. Hiding a frame changes what is displayed. The original capture timestamp remains attached to its frame.
Now consider a second example. A question occurs at 4.100 seconds, an unrelated frame at 4.115 and the answer at 4.130. The time since the previous displayed frame could be 15 milliseconds while the matched exchange took 30. A timing report needs a pairing rule.
## From one sample to a distribution
Suppose five measured intervals are 19, 20, 21, 22 and 118 milliseconds. The median is 21 and the mean is 40. An unusually long sample changes the mean substantially. Report the sample count and collection conditions. One DNS exchange cannot support a claim about typical latency.
!Show the time calculation in three units. Explain why the observed delay cannot be assigned entirely to the server and why the sample cannot measure a TCP handshake.~The interval is 25,000 microseconds, 25 milliseconds or 0.025 seconds. It combines work between two observations. There are no TCP frames to time.
?What is 0.025 seconds in milliseconds?~25~250~2.5~Multiply seconds by 1,000.
?What can one client-side interval isolate?~Total observed turnaround~Exact resolver CPU time~Exact one-way transit~Only the endpoints of the observation are known.
?Which records should you subtract?~The matched question and reply~Any two adjacent frames~Two different clients' first frames~Pair the exchange before calculating.
?What is the median of 19, 20, 21, 22 and 118?~21~40~118~The central ordered value is 21.
@How does Zeek summarize a conversation?|Capture → protocol analysis → logs → join|Zeek model
A packet viewer makes individual bytes visible. For a report covering many observations you might instead need a table of questions and answers. Zeek analyzes the saved packets and emits structured logs. Each log describes a particular view of activity. The DNS record and connection record can refer to the same underlying exchange.
A connection record summarizes endpoints and transport activity. A DNS record describes a question and its response. The two tables have different granularity. A single connection can carry more than one application transaction. Never assume that the number of DNS lines must equal the number of connection lines.
## Join by a recorded key
::Map
dns.log    uid LAB1   query lab.test   answers 192.0.2.20
             |
conn.log   uid LAB1   proto udp        service dns
::
LAB1 is a teaching identifier used by the browser. The real analyzer generates its own uid. Compare equality within one analysis run. Do not rely on a literal string copied from a screenshot or a previous run.
~Prepare the output directory~mkdir -p zeek-out~Training output directory ready~Logs are normally written to the current directory. Keeping derived files separate lets you distinguish inputs from results. On a real machine begin with a fresh directory.
~Change the working directory~cd zeek-out~Working directory: zeek-out~The capture is now one level above you. The path ../dns.pcap names that input without moving it into the log directory.
~Read the supplied capture~zeek -r ../dns.pcap~Model generated conn.log and dns.log~The -r option reads an existing capture. The real utility may return silently and may produce additional logs. Inspect the files instead of expecting a particular console banner.
~Project DNS fields~zeek-cut uid query answers < dns.log~LAB1   lab.test   192.0.2.20~The projection retains a join key and the answered question. It discards other fields from the displayed view. The original log is unchanged.
~Project connection fields~zeek-cut uid proto < conn.log~LAB1   udp~The matching identifier connects the application observation to its transport. A time match alone would be ambiguous if several clients queried the same name.
~Recover a missing detail~zeek-cut query TTLs < dns.log~lab.test   60.000000~The first projection omitted the time to live. Asking for an extra field is different from concluding it was never recorded. Confirm the field name in the log header if your version differs.
## Reproduce with the CLI
In an isolated Ubuntu lab with Zeek installed, check zeek --version. Use the commands in order from the kit directory. These examples assume default tab-separated logs. The angle bracket supplies the selected file as standard input to zeek-cut. If your environment emits JSON, use the matching JSON viewer instead of feeding that file to a TSV reader.
Compare the original question name in Wireshark to the projected value. An analyzer may normalize representation, including character case or formatting. Keep the original capture for byte-level questions and preserve the tool version with the derived files.
## Watch for missing joins
Imagine two DNS transactions share one uid and the connection log lists it once. Joining them yields two result rows. Counting joined rows as distinct connections would double the count. Identify the unit you are reporting before aggregation. If a join fails, inspect the input run, field names and available log scope first.
!Build a compact table showing question, answer, transport and TTL. Name the key that joins the rows and one fact the summary cannot replace.~The DNS and connection projections share a uid. lab.test returned .20 over UDP with a 60-second record lifetime. The selected fields do not reproduce the original Ethernet bytes.
?Which input does -r select here?~A saved capture~A live interface~A DNS zone~The input is the supplied pcap file.
?Which log describes the application question?~dns.log~conn.log alone~The output directory name~The query is a protocol-specific field.
?Which command selects named TSV fields?~zeek-cut~mkdir~cd~The tool reads Zeek log headers to identify fields.
?Two questions share one connection. How many connections should you count?~One~Two~Zero~Count distinct connection identities for this question.
@Did the training rule recognize the question?|Fixture → rule → alert → interpretation|Suricata model
A sensor needs a known input and a predictable result before you can trust its output. Here the input is an ordinary DNS question for lab.test. The supplied rule recognizes this name. The purpose is to verify the observation pipeline. It makes no claim that the question is suspicious.
Suricata reads the offline capture, decodes the network protocols, evaluates the selected DNS content and writes an event when the condition matches. Each stage has its own potential failure. A missing output file, a missing alert and an alert with the wrong identifier are three different findings.
## Read the supplied rule
::Map
Protocol      dns
Buffer        dns.query
Content       lab.test
Message       LAB DNS
Signature ID  1000001       revision 1
::
The message helps a person read the event. The numeric identifier helps a report distinguish rules that might have similar messages. The revision distinguishes changes over the lifetime of a rule. The content check here looks for a sequence in the query buffer. Do not interpret it as a general classification of domain safety.
~Inspect the sample rule~cat lab.rules~LAB DNS · dns.query · content lab.test · sid 1000001 · rev 1~The browser displays a summary. In Ubuntu cat shows the literal rule. Predict what the supplied question contains before comparing any output.
~Prepare a fresh output location~mkdir -p suri-out~Training directory ready~Use an empty directory in a disposable training environment. Reusing an old EVE file can mix records from separate runs and inflate a count.
~Analyze the saved file~suricata -r dns.pcap -S lab.rules -l suri-out~Modeled offline run completed~The input is the bundled capture. The uppercase rule option selects the supplied rule file exclusively for this run. The output option identifies the directory. No live capture is involved.
~Inspect the generated filenames~ls suri-out~eve.json   stats.log~These are representative names for a configured EVE output. A real installation may write additional files. If EVE output is disabled, look at the configuration before concluding that a condition was missed.
~Find the training message~grep 'LAB DNS' suri-out/eve.json~event_type=alert   signature=LAB DNS   signature_id=1000001~This is an abbreviated display of a JSON event. Check event type, signature ID and the associated exchange. Searching for the message alone is convenient for a small exercise but is not a robust way to count arbitrary JSON data.
~Check the matching record count~grep -c 'LAB DNS' suri-out/eve.json~1~The model expects one line containing this message. The two captured frames form one question and one answer. A question rule does not need to alert on both frames.
## Validate with controls
Use the supplied DNS question as a positive control. For a paper negative control, consider a question for example.test. It does not contain the selected content. The browser comparison below models these two names. It does not load a real detection engine. A real validation record should identify the exact rule revision, fixture and engine version.
If a real run differs, separate file access, protocol decoding, rule loading and output configuration. Record the first point where the expected artifact is absent. Preserve the original evidence. Do not change the expected answer merely to make the check pass.
!Write a validation note with the fixture, signature ID, expected alert and one condition that might make the result ambiguous.~dns.pcap includes a lab.test DNS query. The teaching rule 1000001 revision 1 is expected to match it. An old output file could distort the count. The alert establishes a content match only.
?Which field distinguishes this rule?~Signature ID 1000001~UDP port 49152~IP TTL 64~The rule ID is separate from network identifiers.
?What does the -l option specify here?~Log directory~DNS lifetime~Client address~The output path is suri-out.
?Why use a fresh directory?~Avoid mixing runs~Increase packet speed~Change the DNS result~Old output can make a new run look successful.
?What is the positive control?~The known lab.test question~An empty directory~An unrelated backup~A positive control contains the expected matching content.
@Can a valid lookup explain a failed website?|Name resolution → transport → service → user task|Evidence desk
A colleague brings two pieces of evidence: a successful name lookup and a log containing an HTTP 503. They want one definitive explanation. Your job is to decide which relationships can be defended. A strong investigation sometimes ends with a precise statement about missing information.
A web request can depend on name resolution, a transport path, a secure session where applicable, a responding service and an application operation. Each stage answers a different question. A DNS answer supplies an address. It says nothing about whether an application at that address could fulfill a request.
## Draw two evidence chains
::Map
dns.pcap    .10 → .53 → A record .20        no HTTP frames
events.csv  LAB01 → 503 → rollback → 200    no DNS name
Missing link: shared service identity and aligned timestamps
::
The capture contains absolute packet timestamps that can be displayed in different time zones. The sample event file contains only clock times, without a date. Even if two times on screen look similar, a date and time zone are needed before comparing them. The file names do not establish that the datasets come from the same incident.
~List the supplied files~ls~demo.log   events.csv   work~The browser shell shows a subset of the kit. Its packet viewer is separate. In a local extraction confirm that events.csv and dns.pcap are both present before comparing evidence.
~Inspect the event schema~head -n 1 events.csv~EventUTC,ReceivedUTC,Host,Source,Event,Detail~No column gives a request ID, URL or destination IP. Host is a machine label. It cannot be equated to an IP address without a mapping.
~Isolate the probes~grep ',Monitor,' events.csv | sort | cut -d, -f1,5~09:02:00 HTTP200 → 09:04:18 HTTP503 → 09:06:20 HTTP200~The timestamps establish a sequence of sampled outcomes. They do not prove continuous availability between samples or identify which DNS record was used.
~Find the application error~grep ',App,' events.csv~09:04:15 · LAB01 · Config parse failed at line 12~This is a plausible competing explanation. Compare it to the later failed check. The three-second separation is an observation. A causal claim would need the deployed file and additional context.
~Locate the intervention~grep ',ChangeLog,' events.csv~09:06:00 · LAB01 · Rollback~A rollback occurred before the next passing probe. This is consistent with recovery after a configuration change but does not exclude other changes during the interval.
~Test for an explicit name~grep -c 'lab.test' events.csv~0~The supplied rows contain no literal lab.test. Absence of that label in this source is a limitation of the join. It does not prove that the name was unused elsewhere.
## Build a decision table
Open dns.pcap in Wireshark and compare the dns and http display filters. Then inspect the event timeline in the workbook. Write one row per claim: what was observed, the evidence source, and what remains unknown. Keep capture findings separate from application findings.
A useful follow-up would be an authorized service inventory tying the hostname to a deployment at a known date, combined with request logs containing an identifier observed by the application and monitor. Ask for the minimum needed fields. There is no need to collect personal content to answer this exercise.
## Phase project
Combine a diagram of the two DNS frames, the 25-millisecond observation and a timestamped probe timeline. Distinguish your measurement from a causal hypothesis. A reviewer should be able to reproduce your counts using only the supplied files.
!Write the strongest conclusion supported by both sources and propose a discriminating next check. Include one reason that the successful DNS answer is insufficient.~The capture shows an answer for lab.test. The event file shows a failed LAB01 health check and later success. They lack a shared request identity and full time alignment. A dated service mapping and correlated request records could test the proposed connection.
?What does HTTP503 identify here?~One unavailable response~A DNS record type~A completed backup~The monitor reports an application response.
?What date does events.csv provide?~No date~The capture date~The current system date~The fields hold times only.
?Which evidence would best connect the observations?~Aligned request identifiers and service mapping~Matching row colors~Similar filenames~A shared identity can support a cross-source join.
?How many HTTP frames are in the capture?~Zero~One~Three~The file contains only the two DNS datagrams.
@How do you turn a log into a reliable timeline?|Input → select → sort → inspect|Bash
An operations team receives an unsorted export. Before writing a program, use a short pipeline to identify the relevant host and establish a reliable order. A good command-line investigation is reproducible. Another learner should be able to start with the same file and obtain the same rows.
Bash interprets your command line. The programs along a pipeline receive text through standard input and write results to standard output. The pipe joins those streams. Errors usually follow standard error, which is why a warning can still appear even when later stages produce an empty result.
## Break the problem into transformations
::Map
10 newline characters
  minus 1 header     → 9 events
  minus 1 LAB02 row  → 8 LAB01 events
  reorder            → 8 sorted events
  keep first 3       → 3 displayed records
::
The order of operations changes the question. Sorting all relevant rows and taking the first three asks for the earliest events. Taking three rows before sorting only orders that small subset. This difference remains even when both commands display exactly three lines.
~Inspect the schema~head -n 2 events.csv~Header followed by the LAB01 error at 09:04:15~The header is part of the text stream. Identify the time and host columns before using a filter. The first data row is not necessarily the earliest.
~Count the input~wc -l events.csv~10~The sample has a terminating newline on every row. The count includes the header. A file with an unterminated final line needs a separate record-count check.
~Isolate the host~grep -c ',LAB01,' events.csv~8~The surrounding commas make this more specific than searching for LAB01 anywhere. It still assumes the token occurs only in the intended field. A structured parser is safer for more complex input.
~Find the excluded event~grep ',LAB02,' events.csv | cut -d, -f1,5~09:03:00,Success~A backup event belongs to another machine. Removing it changes the population but should leave every LAB01 record intact. Reconcile eight plus one with the original nine.
~Build the earliest sample~grep ',LAB01,' events.csv | sort | head -n 3~HTTP200 at 09:02:00, Modified at 09:03:50, Restart at 09:04:10~The first field is a fixed-width time. Under the exercise assumptions it sorts chronologically. Confirm the first row is earlier than the original first row. The full command displays all columns.
~Compare receipt order~grep ',LAB01,' events.csv | sort -t, -k2,2 | cut -d, -f1,2,5~Modified moves after HTTP503~The separator option defines comma-delimited fields. The key starts and ends at field two. The last stage shows both clocks and keeps the event name so the row can be recognized across views.
## Compare against a misleading shortcut
::Bash
grep ',LAB01,' events.csv | head -n 3 | sort | cut -d, -f1,5
::
This shortcut considers only Error, Modified and Restart from the initial host-filtered order. It cannot recover the earlier HTTP200 near the bottom of the file. The result appears neat but answers a different question. Use an invariant such as the known earliest healthy record to catch this mistake.
## What makes a pipeline fragile?
If the file begins with a date in day-month-year order, a lexical sort is generally not chronological across months. If times cross midnight, the date is essential. If a detail contains a comma, a simple field split may shift columns. Write the assumptions beside the pipeline so the next learner knows when to switch to a real parser.
In a real shell, immediately after a pipeline the normal exit status usually reflects the last command unless pipefail is enabled. A successful head does not establish that the earlier filter found any records. Inspect intermediate stages and check counts before relying on the final result.
!Provide the first three LAB01 events and explain why selecting three physical lines first can give a different answer. Include a count reconciliation.~The full filter retains eight records. Sorting them gives HTTP200, Modified and Restart. Selecting the first three before sorting excludes the earliest healthy check. One LAB02 event and one header explain the difference from ten lines.
?What does a pipe normally connect?~Standard output to standard input~Two file names~Two directory trees~The next program receives the prior program's output.
?What is included in the count of ten?~The header~Ten incidents~Only LAB01 records~The count measures newline characters.
?Which field orders arrival?~ReceivedUTC~Source~Host~The receiving system records its own timestamp.
?Why sort before head?~The earliest row can be anywhere~It adds a header~It changes the host~Limiting first permanently removes candidates.
@How do fields become a frequency table?|Record → field → group → count|Bash
A timeline answers when something happened. A frequency table answers how often a category appeared. Build both views from the same input and explain why neither replaces the other. You will work with awk, a text-processing language that applies a pattern and an action to each input record.
By default awk separates fields using whitespace. Our file uses commas. The option -F, sets a comma separator. The built-in variable NR is the record number. In this single-file example the first record is the header. The condition NR>1 skips it. Within the action, $1 means the first field and $0 means the whole record.
## Decode a small program
::Map
awk   -F,   'NR>1 {print $4}'   events.csv
       |       |        |           |
  separator    |   Source field     input
          skip header
::
Use single quotes around the program in Bash. That keeps the dollar sign available for awk. Without quoting, the shell may try to substitute a positional parameter before awk receives its instructions. A blank column can result from mistaken quoting or a wrong separator.
~Check record numbering~awk -F, 'NR>1 {print $1}' events.csv~Nine occurrence times, beginning 09:04:15~Printing just one column is an inexpensive schema check. Compare the first time with the original first row. Do not expect sorting until a sort stage is present.
~Select host names~awk -F, 'NR>1 {print $3}' events.csv~Eight LAB01 values and one LAB02 value~Projecting a column preserves its original order. LAB01 appears on both sides of the LAB02 entry. Predict how many groups a run-length counter sees before sorting.
~Observe adjacent groups~awk -F, 'NR>1 {print $3}' events.csv | uniq -c~1 LAB01, 1 LAB02, 7 LAB01~The counter merges neighboring equal lines. The first and last LAB01 groups are separated by a different label. The result is a sequence of runs, not a global frequency table.
~Combine equal hosts~awk -F, 'NR>1 {print $3}' events.csv | sort | uniq -c~8 LAB01, 1 LAB02~After sorting, all equal strings are adjacent. The counts still add to nine, but now there is exactly one group for each host. Check both the total and the distinct labels.
~Count sources~awk -F, 'NR>1 {print $4}' events.csv | sort | uniq -c~Monitor 3, Service 2, four other sources 1 each~Monitor is the largest group because it produced three observations. This is a count of rows emitted by that component, not a count of outages. Service emitted two restart records.
~Change the unit~awk -F, 'NR>1 {print $5}' events.csv | sort | uniq -c~HTTP200 and Restart occur twice each~Notice how grouping by Event separates the outcomes previously combined under Monitor. The same nine rows answer a different question because you changed the grouping key.
## A second method
For this simple fixture you can obtain the same column using tail and cut. Compare the source counts below with the earlier awk result. If one method includes a Source group, inspect whether the header was skipped.
::Bash
tail -n 9 events.csv | cut -d, -f4 | sort | uniq -c
::
This alternative hard-codes nine. If a tenth event arrives, it silently drops a real record. The NR condition is more robust when only the data length changes. If a second header appears in the middle of a concatenated file, even that condition needs revisiting.
## Know when to change tools
A quoted value such as “North, desk” contains a literal comma. Splitting on every comma breaks it into two fields. A CSV reader can distinguish the delimiter from punctuation inside a quoted field. The next lesson moves to named fields and a parser designed for that format.
!Produce host and source frequency tables. Explain why the two LAB01 groups in the unsorted output represent one host and why three Monitor records do not mean three failures.~The unsorted groups are 1 and 7 for LAB01. They total eight. The Monitor group contains two HTTP200 rows and one HTTP503. Group names define the meaning of the count.
?What does NR>1 skip here?~First record~Last field~All duplicate rows~The header is the first record.
?What sets the comma separator?~-F,~-n 3~-c~The field separator is given to awk.
?Which field contains Event?~$5~$3~$4~Count from one using the CSV header.
?What should all source counts total?~9~8~10~There are nine data records across both hosts.
@How does Python know which column is the host?|CSV → dictionary → generator → Counter|Python
Imagine receiving another export in which Host and Source have swapped positions. A script that prints field three will still run, but it may count the wrong thing. A dictionary lets you describe which field you mean by its header. This method survives a change in order when the header names remain stable.
Python represents the imported rows as a list. A list has an order and accepts integer indexes. Each row is a dictionary mapping names to values. By default csv.DictReader reads text fields as strings. A field that resembles a number is still a string unless you convert it deliberately.
## Trace one lookup
::Map
rows                  list of nine dictionaries
  rows[0]             first physical data record
    ["Host"]          "LAB01"
    ["Source"]        "App"
    ["Event"]         "Error"
::
A list starts at index zero. That does not make the header row zero. DictReader has already used the header to name the fields. The first dictionary corresponds to the first data record, which is the error at 09:04:15.
## Prepare the interpreter
From an Ubuntu terminal in the extracted kit folder, start python3. Enter the short examples in the same interpreter session. For the browser, use the built-in simulation. It recognizes the guided expressions only. The first import brings in rows from triage.py, a supplied module that opens the neighboring CSV using a path relative to the script.
~Load the fixture~from triage import rows~Imported rows · no printed output in Python~An import makes a name available. The file prepares the rows, while a main guard prevents the command-line report from printing on import. The simulator confirms this step without executing Python.
~Check the population~len(rows)~9~len counts list entries. The header has already been consumed. Compare the answer with the shell line count of ten and explain the one-row difference.
~Read a named field~rows[0]["Host"]~LAB01~The list index chooses a row and the string key chooses a field. Field spelling and capitalization matter. A misspelled key should be investigated as a schema problem instead of silently turning into a zero count.
~Import the counter~from collections import Counter~Counter available~Counter is a standard library class. It stores a mapping from a value to the number of times that value was seen. You do not need to initialize every possible host before reading the file.
~Count by host~Counter(r["Host"] for r in rows)~Counter with LAB01 8 and LAB02 1~The expression inside Counter yields one host name per record. Each yielded name increments the corresponding entry. A generator can feed values one at a time even though the input list is already in memory.
~Count by event~Counter(r["Event"] for r in rows)~Restart 2, HTTP200 2, five other labels 1 each~Changing only the key changes the measurement. Check that the values add to nine and compare with the awk frequency table. Ordering of equally frequent labels is not the important comparison.
## Build a standalone reader
Save the following as practice.py next to the CSV. This local version shows how the imported rows are constructed. It is intentionally separate from the limited browser interpreter.
::Local
import csv
from collections import Counter
from pathlib import Path
path = Path(__file__).with_name("events.csv")
with path.open(newline="", encoding="utf-8-sig") as f:
    reader = csv.DictReader(f)
    if "Host" not in (reader.fieldnames or []):
        raise ValueError("Missing Host header")
    counts = Counter(row["Host"] for row in reader)
print(counts)
::
The with block closes the file when processing ends. The newline option lets the CSV module handle record boundaries. The encoding handles a possible UTF-8 byte order mark. The explicit check distinguishes a missing column from an empty group. For real data, decide separately how to handle blank host values and duplicate headers.
## Test the design on paper
Move Host to the last column together with its values. Named lookup still works. Rename Host to Machine without updating the reader and the check fails clearly. These are different changes. The first alters order, while the second changes the schema contract.
!Submit two counters, one by Host and one by Event. Document what you expect from a rearranged header, a renamed header and an empty file.~The host counts are eight and one. Reordering named columns is harmless when each value moves with its header. A renamed or missing Host column triggers the explicit schema check. An empty file should not be reported as a successful review.
?What is rows[0]?~First data dictionary~The header text~The final row~List positions begin at zero after header processing.
?Which change can preserve named lookup?~Reorder complete columns~Remove the header~Change the key spelling~Names still identify values after reordering.
?What does len(rows) count?~Data records~Characters~Unique hosts~The list contains one item per parsed record.
?Which standard module provides Counter?~collections~csv~pathlib~Counter maintains frequencies for the values it consumes.
@How late was the file-change record?|Parse → subtract → rank → verify|Python
A record arriving late can change the story told by a dashboard. Measure the delay for each event instead of relying on its screen position. The supplied Python file includes a function called lag. You will inspect its assumptions, compare two rows and identify the maximum without changing the original records.
A timestamp has a representation and a meaning. The text 09:03:50 is a representation. The header tells us whether that time refers to production or receipt. Subtracting occurrence from receipt measures the observed delay between those two clocks. It does not isolate a particular network component.
## Work one example by hand
::Map
EventUTC       09:03:50
ReceivedUTC    09:05:10
To 09:04:00          10 seconds
To 09:05:00          60 seconds
To 09:05:10          10 seconds
Total                80 seconds
::
The file-change record sits third in the physical file after the header. Its list index is two. Sorting the input would change the index. Use that position only as a convenient example, then find the maximum by applying a function to all records.
~Import the helper~from triage import rows, lag~Rows and lag available~In a local Python interpreter the import is silent. The function parses both fields with the same format. Read triage.py in a text editor and locate the return statement before continuing.
~Read the start~rows[2]["EventUTC"]~09:03:50~The start of the measurement is the recorded modification. If you instead start at the application error, you are calculating the separation between different events.
~Read the end~rows[2]["ReceivedUTC"]~09:05:10~The end comes from the same row. The next physical row may belong to a different source. Pair within a record before comparing across records.
~Calculate the delay~lag(rows[2])~80.0~Subtracting two datetime values gives a duration. The total_seconds method expresses that duration in seconds. The decimal value is normal even when the timestamps have no fractional part.
~Find the largest delay~max(map(lag, rows))~80.0~map applies the function once to each row. max compares its outputs. On an empty collection max needs a defined fallback or a deliberate error. A default zero could conceal missing input.
~Recover the corresponding event~max(rows, key=lag)["Event"]~Modified~The key argument supplies the comparison rule while preserving the original row. If two rows tie, max returns the first encountered maximum. Return all tied records when your reporting policy requires that.
## Inspect the implementation
::Local
from datetime import datetime
def parse(clock):
    return datetime.strptime(clock, "%H:%M:%S")
def delay(row):
    end = parse(row["ReceivedUTC"])
    start = parse(row["EventUTC"])
    return (end - start).total_seconds()
::
The directives describe a 24-hour clock, minutes and seconds. Invalid times should fail validation. A record with 09:70:10 is malformed. A negative delay requires a different investigation. It could reflect a missing date, clock disagreement or an incorrect mapping.
## Test the midnight assumption
An event at 23:59:58 received at 00:00:03 the next day has a five-second delay. Without a date the end appears earlier than the start. Taking an absolute value would produce a large, misleading answer. Use complete timestamps with explicit time zones and compare them on a common time basis. The supplied fixture assumes a single UTC day.
## Distinguish the three intervals
The change happened 25 seconds before the application error. Its record arrived 54 seconds after the error record. Its own observed arrival delay was 80 seconds. These statements use three different pairs of timestamps. Annotate each endpoint when writing the report.
!Find the largest delay independently of row position. Explain how your method treats an empty file, a tie and a midnight crossing.~Modified has an observed delay of 80 seconds. Check for an empty dataset before ranking. Retain all records matching the maximum if ties matter. A clock-only record spanning midnight needs full dates before a trustworthy comparison.
?Which subtraction measures observed delay?~Receipt minus occurrence~Occurrence minus receipt~Last row minus first row~Pair the two clocks from the same record.
?What is the index of the third row?~2~3~1~Indexes start at zero.
?What does max with key=lag return here before indexing?~A row dictionary~Only a timestamp~A filename~The key controls comparison, not the returned object.
?What is missing from a clock-only midnight example?~The calendar date~The row count~The event color~The date identifies the next day.
@When did service recover after the failed check?|Import → filter → order → select|PowerShell
A quick script reports a negative recovery interval. It chose the earliest success in the file, but that success occurred before the failure. Build a report that selects the correct host, identifies a failure and considers only later successful checks.
A PowerShell pipeline passes objects. Import-Csv creates one object for each data row. The header names become properties. The value of EventUTC is still text in this example. PowerShell can compare the fixed-width times as strings only because they are all formatted identically and refer to one UTC day.
## Write the selection rule before the code
::Map
09:02:00   HTTP200    earlier success · exclude
09:04:18   HTTP503    failure · start
09:06:20   HTTP200    later success · end
::
A label alone is insufficient. The selected recovery must have the expected host, the expected event and an occurrence time after the chosen failure. If several successes qualify, take the earliest qualifying one. If none qualify, report that recovery has not been observed in the available data.
~Import once~$rows = Import-Csv .\events.csv~Nine objects assigned~An assignment normally produces no visible table in PowerShell. Use the same session throughout the lesson. The browser stores a temporary model of the variables until Reset lab or close.
~Group by host~$rows | Group-Object Host~LAB01 8 · LAB02 1~This is a sanity check before filtering. The unrelated LAB02 backup should not become part of the service timeline. Check the original population even if you are interested in only one machine.
~Build a host timeline~$timeline = $rows | Where-Object Host -eq LAB01 | Sort-Object EventUTC~Eight rows sorted by occurrence~Where-Object selects records. Sort-Object orders them using a property. Keep the result as objects until you are finished calculating. Formatting is a presentation step.
~Find the failure~$failure = $timeline | Where-Object Event -eq HTTP503 | Select-Object -First 1~09:04:18~The input is already sorted. First therefore means earliest within this filtered timeline. Without the sort it would mean first in file order.
~Find the next success~$recovery = $timeline | Where-Object { $_.Event -eq 'HTTP200' -and $_.EventUTC -gt $failure.EventUTC } | Select-Object -First 1~09:06:20~The current object is represented by $_ inside the filter. Both conditions must hold. The 09:02:00 record fails the time condition even though its status is successful.
~Measure the gap~([TimeSpan]::Parse($recovery.EventUTC) - [TimeSpan]::Parse($failure.EventUTC)).TotalSeconds~122~Parsing each value as a time interval from midnight makes subtraction numeric for this fixture. TotalSeconds includes the two full minutes as well as the final two seconds.
## Review the complete report
Open investigate.ps1 from the kit in a text editor. It uses the script directory to locate events.csv. It also checks that both selected objects exist before computing the difference. If script execution is restricted, use the individual commands here without changing system policy.
A human-readable Format-Table can be useful for the final report. Do not pipe its formatting objects into the date calculation. Keep the underlying timeline available so another question can be asked without re-importing the file.
## Handle multiple incidents
Suppose two failed probes occur before a single passing probe. One policy treats them as a continuous incident starting at the first failure. Another measures time since the most recent failed check. The same records produce different values. State the policy before selecting rows. This lesson uses the first failure followed by the first later success.
The 122-second value describes the observed check gap. If the service recovered between probes, the exact time remains unknown. Preserve that qualification in an exported summary.
!Submit the two selected events and the calculation. Explain why the earlier HTTP200 was excluded and how your report should handle missing recovery.~The failure at 09:04:18 precedes the first later passing probe at 09:06:20. The gap is 122 seconds. A missing success is an unresolved observation, not zero seconds.
?Why sort before selecting the first failure?~To select the earliest occurrence~To discard the original host~To turn a time into a number~First selects by position, so order matters.
?What makes the earlier HTTP200 unsuitable?~It precedes the failure~It is missing a host~It is a duplicate header~The qualifying response must be later.
?What does $_ mean inside the filter?~Current pipeline object~The first row only~An output filename~The script block tests each candidate row.
?Which property includes complete minutes in seconds?~TotalSeconds~Seconds component alone~Hours~The seconds component alone would discard the full minutes.
@Can your report detect its own mistakes?|Fixture → expectation → failure → correction|Python
A script runs without exceptions and produces a number. That alone says very little about whether it selected the correct records. A regression test compares behavior against an independently justified expectation. Its purpose is to detect when later edits break something that previously worked.
Start with the nine supplied events. A separate hand calculation shows the largest arrival delay is 80 seconds. The LAB02 backup is unrelated to the service incident. These facts give three different checks: input shape, a specific numeric outcome and the scope of the calculation.
## Decide what is under test
::Map
Given       nine fictional records on one UTC day
When        compute receipt time minus occurrence
Then        maximum is 80 seconds for Modified
Control     expecting 79 must fail
::
A useful test can fail for a specific reason. Comparing a function to itself will pass even when both sides contain the same mistake. Record how you derived the expected value. In this example you can subtract 09:03:50 from 09:05:10 manually.
~Load the functions~from triage import rows, lag~Fixture and helper ready~Start in a fresh interpreter to avoid relying on variables from earlier lessons. Inspect the input once before constructing assertions. The browser interpreter models these individual examples.
~Check the fixture size~assert len(rows) == 9~Pass~An assertion raises AssertionError when the condition is false. A passing assertion normally prints nothing in Python. A count check catches missing or duplicated records but cannot prove the contents are right.
~Check the numeric result~assert max(map(lag, rows)) == 80~Pass~The expected value comes from independent arithmetic. If this test fails, inspect the row responsible for the maximum and confirm the clock fields before changing the expectation.
~Check the identity~assert max(rows, key=lag)["Event"] == "Modified"~Pass~Two implementations can produce the same maximum for different records. Checking the identity helps distinguish that case. If ties are allowed, define the selection rule explicitly.
~Run a negative control~assert max(map(lag, rows)) == 79~Expected AssertionError~This deliberate mismatch is the successful outcome of the control exercise. It demonstrates that the comparison is active. Run it as a separate interactive command. If used in a script, an uncaught assertion ends that run.
~Check order independence~assert max(map(lag, reversed(rows))) == 80~Pass~A maximum should be independent of record order for this fixture. Reversing the input is a cheap way to challenge an implementation that accidentally returns the first or last item.
## Create repeatable tests
Save the following local example as test_report.py beside triage.py. From that folder run python3 -m unittest -v test_report in Ubuntu. The standard library test runner discovers the test methods and reports each result. The deliberate failing control above is excluded from this passing suite.
::Local
import unittest
from triage import rows, lag

class ReportTests(unittest.TestCase):
    def test_population(self):
        self.assertEqual(len(rows), 9)

    def test_peak(self):
        self.assertEqual(max(map(lag, rows)), 80)

    def test_invalid_clock(self):
        bad = dict(rows[0], EventUTC="09:70:10")
        with self.assertRaises(ValueError):
            lag(bad)
::
The malformed row is a new dictionary. The original fixture stays unchanged. An expected exception is a valid result when the input violates a documented rule. Bare assert statements can be removed by optimized Python execution. Use the test framework for repeatable checks and explicit validation for production input.
## Phase project
Write a brief README identifying the input files, required interpreter and command to run the report. Include host totals, maximum delay, the gap between the failed and healthy checks and one limitation. Ask whether a different reader could reconstruct every figure using only those files. Preserve a passing test result and the reason your negative control failed.
!Provide a test matrix for normal input, reversed input, a malformed time and an empty collection. State the result expected in each case and separate the control failure from a genuine defect.~The normal and reversed samples both yield 80 seconds. An invalid minute triggers ValueError. An empty collection needs an explicit no-data policy. The 79-second assertion fails intentionally and should not be left in the passing suite.
?Why use a hand-calculated expected value?~Independence from the code under test~Faster sorting~More input records~Repeating the same algorithm can reproduce the same error.
?Which tool collects named test methods?~unittest~DictReader~Counter~The unittest runner discovers test methods and summarizes their outcomes.
?What property does reversing the records test?~Order independence~Date formatting~File permissions~Changing order should not alter the maximum.
?Which fixture value is malformed?~09:70:10~09:07:10~23:59:59~A minute field cannot equal seventy.`
const workbookIds=cyberUnits.flatMap(u=>u.ids)
const practiceCSV=linuxCSV.split('\n').slice(1).map(row=>row.split(','))
const practiceLag=r=>Date.parse('2025-01-01T'+r[1]+'Z')/1000-Date.parse('2025-01-01T'+r[0]+'Z')/1000
const practiceModes=[
 ['Empty cache','After reply','Repeat delivery'],
 ['First block','Second block','Boundary'],
 ['Request','Response','Both'],
 ['Question','Answer','TTL countdown'],
 ['Seconds','Milliseconds','Microseconds'],
 ['Connection','DNS','Joined'],
 ['Positive control','Negative control','Compare'],
 ['Capture','Monitor','Compare'],
 ['File order','Occurrence','Arrival'],
 ['Host','Source','Event'],
 ['First row','Host counts','Event counts'],
 ['File order','By delay','Peak only'],
 ['All checks','Failures','Recovery'],
 ['Original','Reversed','Negative control']
]
function practiceTable(i,n){
 const t=foundations[systemModules[i]?.foundation]
 if(t)return fieldTable(["Scenario","Result"],[[t.choices[n],t.results[n]]])
 if(i>=20){
  const {records,options}=systemModules[i]
  return fieldTable(['Observation','Possible decisions'],[[records[n][0],options.join(' / ')]])
 }
 const table=fieldTable,rows=practiceCSV.slice()
 const tally=k=>Object.entries(rows.reduce((o,r)=>{o[r[k]]=(o[r[k]]||0)+1;return o},{}))
 const frames=[['1','192.0.2.10:49152','192.0.2.53:53','68'],['2','192.0.2.53:53','192.0.2.10:49152','84']]
 if(i===6)return table(['Device','State'],[['Host A',n?'.53 → 02:00:00:00:00:02':'No entry'],['Switch',n?'A → port 1 · B → port 2':'No learned addresses'],['Next frame',['Broadcast request','Unicast data','Cached unicast'][n]]])
 if(i===7)return table(['Network','Usable hosts','Broadcast'],[['.0','.1 – .62','.63'],['.64','.65 – .126','.127']].filter((r,k)=>k===n||n===2))
 if(i===8)return table(['Frame','Source','Target','Bytes'],n===2?frames:[frames[n]])
 if(i===9)return table(['Field','Value'],[[['Question','lab.test'],['Type','A'],['ID','0x1234']],[['Resolver','192.0.2.53'],['Answer','192.0.2.20'],['TTL','60 seconds']],[['After 0 seconds','60 remaining'],['After 25 seconds','35 remaining'],['After 60 seconds','Refresh required']]][n])
 if(i===10)return table(['Observation',practiceModes[4][n]],[['Request',0],['Response',[0.025,25,25000][n]],['Difference',[0.025,25,25000][n]]])
 if(i===11)return table(['Field','Value'],[['uid','LAB1'],...(n===1?[]:[['proto','udp']]),...(n===0?[]:[['query','lab.test'],['answers','192.0.2.20']])])
 if(i===12)return table(['Query','Contains lab.test?'],['lab.test','example.test'].filter((v,k)=>n===2||k===n).map(v=>[v,v.includes('lab.test')?'Yes':'No']))
 if(i===13)return table(['Source','Observed','Missing'],[['dns.pcap','A = .20','HTTP request'],['events.csv','LAB01 · HTTP503','Domain and date']].filter((r,k)=>n===2||k===n))
 if(i===14)return table(['Event UTC','Arrival','Event'],(n?rows.sort((a,b)=>a[n-1].localeCompare(b[n-1])):rows).filter(r=>r[2]==='LAB01').map(r=>[r[0],r[1],r[4]]))
 if(i===15||i===16){
  if(i===16&&!n)return table(['Key','Value'],linuxCSV.split('\n')[0].split(',').map((v,j)=>[v,rows[0][j]]))
  return table(['Group','Count'],tally(i===15?n+2:n===1?2:4))
 }
 if(i===17){
  if(n)rows.sort((a,b)=>practiceLag(b)-practiceLag(a))
  return table(['Event','Start','Arrival','Delay (s)'],rows.slice(0,n===2?1:9).map(r=>[r[4],r[0],r[1],practiceLag(r)]))
 }
 if(i===18)return table(['Time','Check'],rows.filter(r=>r[3]==='Monitor'&&(!n||(n===1?r[4]==='HTTP503':r[4]==='HTTP200'&&r[0]>'09:04:18'))).sort().map(r=>[r[0],r[4]]))
 if(n===1)rows.reverse()
 const peak=Math.max(...rows.map(practiceLag))
 return table(['Test','Result'],[['First record',rows[0][4]],['Expected',n===2?79:80],['Measured',peak],['Comparison',peak===(n===2?79:80)?'Pass':'AssertionError (expected)']])
}
function compilePractice(){
 const sections=practiceSource.trim().split(/^@/m).slice(1)
 sections.forEach((section,k)=>{
  const i=k+6,lines=section.trim().split('\n')
  const [title,path,shell]=lines.shift().split('|'),x=cyberExercises[workbookIds[i]]
  const m={title,flow:path.split(' → '),shell,tasks:[],exam:[],outputs:[],demo:x.title,prompt:'Compare the views. '+x.challenge,reason:x.result}
  const text=[],mode=i<=7?'Model':i<=10?'Filter':i===11||i===12?'CLI':i<=15?'Bash':shell
  const setup=x.tools.map(t=>cyberTools[t][0]+' — '+cyberTools[t][2]).join('\n')
  for(const line of lines){
   if(line.startsWith('~')){
    const [,name,cmd,result,why]=line.split('~')
    if(!m.tasks.length){
     text.push('## Prepare your workspace',setup,
      i<=7?'The browser uses teaching labels for the topology model. These labels are not terminal commands. Reproduce the experiment in the graphical simulator using the instructions below.':
      i<=10?'Enter one display filter at a time in the packet viewer. These expressions belong in Wireshark’s filter bar, not a Linux shell. The browser uses only the supplied frame pair.':
      'Use the guided simulator to predict and compare results. It supports the listed examples only. Local examples need the named software and extracted kit. Start with a fresh session and follow the steps in order.',
      '## Guided practice')
    }
    const n=m.tasks.length
    m.tasks.push([name,'Step '+(n+1)+' · '+name+'. Compare the output with the study example.',cmd,why])
    m.outputs.push(result)
    text.push('## '+cyberPad(n+1)+'   '+name,'::'+mode,cmd,'::','Expected observation · '+result,why)
   }else if(line.startsWith('!')){
    ;[m.project,m.report]=line.slice(1).split('~')
    text.push('## Independent investigation',m.project,'## Worked answer',m.report)
   }else if(line.startsWith('?')){
    const [q,a,b,d,why]=line.slice(1).split('~')
    const options=[b,d],correct=(i+m.exam.length)%3
    options.splice(correct,0,a)
    m.exam.push([q,options,correct,why])
   }else text.push(line)
  }
  const pos=i%3,choices=x.choices.slice(1)
  choices.splice(pos,0,x.choices[0])
  m.exam.unshift([x.question,choices,pos,x.result])
  m.prompt='Switch between '+practiceModes[k].join(', ')+'. '+x.challenge
  m.answer=text.join('\n').replace(/^::(\w+)$/gm,'$1\n'+labFence).replace(/^::$/gm,labFence)+'\n## Further reading\n'+practiceRefs[k]
  systemModules[i]=m
 })
}
function labPrompt(i){
 if(systemModules[i]?.foundation!==undefined)return "$"
 if(i>=20)return '>'
 if(i===4||i===5||i===18)return 'PS>'
 if(i===16||i===17||i===19)return '>>>'
 return i>=6&&i<=10?'›':'$'
}
// Interpret the supported display filters against the two bundled DNS frames.
const lessonPackets=[0,1].map(n=>({
 'frame.number':n+1,'frame.time_relative':n*0.025,'eth.type':2048,'ip.proto':17,
 'ip.src':n?'192.0.2.53':'192.0.2.10','ip.dst':n?'192.0.2.10':'192.0.2.53',
 'udp.srcport':n?53:49152,'udp.dstport':n?49152:53,
 'dns.flags.response':n,'dns.id':4660,'dns.qry.name':'lab.test',
 ...(n?{'dns.flags.rcode':0,'dns.a':'192.0.2.20','dns.resp.ttl':60}:{})
}))
function packetFilter(expression){
 const parsed=expression.match(/^([\w.]+)(?:\s*(==|>|<)\s*"?([\w.]+)"?)?$/)
 const [,key,op,value]=parsed||[]
 const protocol=['frame','eth','ip','dns','udp','tcp','http'].includes(key)
 if(!parsed||(!op&&!protocol)||(op&&key!=='udp.port'&&!Object.hasOwn(lessonPackets[1],key)))throw Error('Try a supported display filter, for example udp.port == 53 or dns.flags.response == 1.')
 const selected=lessonPackets.filter(p=>{
  if(!op)return key!=='tcp'&&key!=='http'
  const fields=key==='udp.port'?['udp.srcport','udp.dstport']:[key]
  return fields.some(field=>{
   const actual=p[field],target=typeof actual==='number'?Number(value):value
   return op==='=='?actual===target:op==='>'?actual>target:actual<target
  })
 })
 return [selected.length+' of 2 frames',...selected.map(p=>'#'+p['frame.number']+'   '+p['frame.time_relative'].toFixed(3)+' s   '+p['ip.src']+':'+p['udp.srcport']+' → '+p['ip.dst']+':'+p['udp.dstport']+'   '+(p['dns.a']?'A 192.0.2.20 · TTL 60':'lab.test A?'))].join('\n')
}
function practiceRun(i,cmd,s){
 if(i>=20)return runCase(i,cmd)
 const m=systemModules[i],step=m.tasks.findIndex(t=>t[2]===cmd)
 const fail=msg=>{throw new Error(msg)}
 if(cmd==='help')return m.tasks.map(t=>t[2]).join('\n')+(i===7?'\nTry address N or route A B with final octets 0–255.':i>=8&&i<=10?'\nAlso try udp.port == 53, ip.dst == 192.0.2.53 or dns.qry.name == "lab.test"':'')
 if(i>=8&&i<=10)return packetFilter(cmd)+(step>=0?'\n'+m.outputs[step]:'')
 if(i===7&&/^(address \d{1,3}|route \d{1,3} \d{1,3})$/.test(cmd)){
  const [,a,b]=cmd.split(' ').map(Number)
  if(a>255||b>255)fail('A final octet must be between 0 and 255.')
  const base=n=>Math.floor(n/64)*64
  const role=n=>n===base(n)?'network':n===base(n)+63?'broadcast':'host'
  if(b!==undefined){
   if(role(a)!=='host'||role(b)!=='host')return 'Use ordinary host addresses. A is '+role(a)+' and B is '+role(b)+'.'
   return base(a)===base(b)?'Same /26 · local delivery':'Different prefixes · no route in the training model'
  }
  return '192.0.2.'+a+' · '+role(a)+'\nNetwork .'+base(a)+'/26 · hosts .'+(base(a)+1)+' to .'+(base(a)+62)+' · broadcast .'+(base(a)+63)
 }
 if(i===13||i===14)return linuxRun(cmd,s)
 if(i===15){
  const match=cmd.match(/^awk -F, 'NR>1 \{print \$([1-6])\}' events\.csv(.*)$/)
  if(!match)return linuxRun(cmd,s)
  let values=practiceCSV.map(r=>r[Number(match[1])-1])
  const ops=match[2].split('|').slice(1).map(v=>v.trim())
  for(const op of ops){
   if(op==='sort')values.sort()
   else if(op==='uniq -c'){
    const groups=[]
    for(const v of values){if(groups.at(-1)?.[1]===v)groups.at(-1)[0]++;else groups.push([1,v])}
    values=groups.map(pair=>pair.join(' '))
   }else fail('Use sort or uniq -c after the awk field selection.')
  }
  return values.join('\n')
 }
 if(step<0)fail('Use help or insert a guided example. This model does not execute arbitrary input.')
 if(i===11||i===12){
  if(step===0)s.ready=true
  if(step===1){if(i===11&&!s.ready)fail('Create zeek-out first.');s.folder=true}
  if(step===2){if(!s.folder)fail('Complete the output directory step first.');s.logs=true}
  if(step>=3&&!s.logs)fail('Run the offline capture example before reading the output.')
 }
 if(i<14)return m.outputs[step]
 const rows=practiceCSV
 if(step===0){s.imported=true;return m.outputs[step]}
 if(!s.imported)fail('Run the first import in this session.')
 if(i===16){
  if(step===1)return String(rows.length)
  if(step===2)return rows[0][2]
  if(step===3){s.counter=true;return 'Counter available'}
  if(!s.counter)fail('Import Counter first.')
  const counts={}
  for(const r of rows){const key=r[step===4?2:4];counts[key]=(counts[key]||0)+1}
  return 'Counter('+JSON.stringify(counts)+')'
 }
 if(i===17){
  if(step<3)return rows[2][step-1]
  if(step===3)return String(practiceLag(rows[2]))
  if(step===4)return String(Math.max(...rows.map(practiceLag)))
  return rows.slice().sort((a,b)=>practiceLag(b)-practiceLag(a))[0][4]
 }
 if(i===18){
  if(step===1)return ['LAB01','LAB02'].map(h=>h+' '+rows.filter(r=>r[2]===h).length).join('\n')
  if(step===2){s.timeline=rows.filter(r=>r[2]==='LAB01').sort();return s.timeline.length+' sorted records assigned'}
  if(!s.timeline)fail('Assign $timeline first.')
  if(step===3){s.failure=s.timeline.find(r=>r[4]==='HTTP503');return 'Failure assigned · '+s.failure[0]}
  if(!s.failure)fail('Assign $failure first.')
  if(step===4){s.recovery=s.timeline.find(r=>r[4]==='HTTP200'&&r[0]>s.failure[0]);return 'Recovery assigned · '+s.recovery[0]}
  if(!s.recovery)fail('Assign $recovery first.')
  return String(practiceLag([s.failure[0],s.recovery[0]]))
 }
 const input=step===5?rows.slice().reverse():rows
 const peak=Math.max(...input.map(practiceLag))
 const ok=step===1?rows.length===9:step===3?input.find(r=>practiceLag(r)===peak)[4]==='Modified':peak===(step===4?79:80)
 return ok?'Pass':'AssertionError · expected '+(step===4?79:80)+', observed '+peak
}
