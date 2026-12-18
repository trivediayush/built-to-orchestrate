import type { CurriculumSectionId, LessonStep } from '../types/course';

export type Language = 'en' | 'hi';

export interface BiText {
  en: string;
  hi: string;
}

export const SECTION_LABELS: Record<CurriculumSectionId, BiText> = {
  linux: { en: 'Linux', hi: 'लिनक्स' },
  networking: { en: 'Networking', hi: 'नेटवर्किंग' },
  kubernetes: { en: 'Kubernetes', hi: 'कुबरनेटीस' },
  security: { en: 'Security', hi: 'सुरक्षा' },
};

export const SECTION_HINTS: Record<CurriculumSectionId, BiText> = {
  linux: { en: 'Beginner', hi: 'शुरुआती' },
  networking: { en: 'Beginner → Adv', hi: 'शुरुआती → उन्नत' },
  kubernetes: { en: 'Beginner → Adv', hi: 'शुरुआती → उन्नत' },
  security: { en: 'Advanced', hi: 'उन्नत' },
};

export const STEP_CATEGORY_LABELS: Record<LessonStep['category'], BiText> = {
  Problem: { en: 'Problem', hi: 'समस्या' },
  Internals: { en: 'Internals', hi: 'आंतरिक संरचना' },
  Mechanism: { en: 'Mechanism', hi: 'कार्यप्रणाली' },
  Flow: { en: 'Flow', hi: 'प्रवाह' },
  Failure: { en: 'Failure', hi: 'त्रुटि / विफलता' },
  Recap: { en: 'Recap', hi: 'सारांश' },
};

export const MODULE_HI: Record<string, string> = {
  'mod-linux-os': 'लिनक्स OS, प्रोसेस और अनुमतियाँ',
  'mod-linux-net': 'लिनक्स नेटवर्किंग, DNS और रूटिंग',
  'mod-load-balancing': 'लोड बैलेंसिंग और ट्रैफ़िक प्रबंधन',
  'mod-01-kernel': 'कंटेनर कर्नेल आइसोलेशन',
  'mod-02-runtimes': 'Docker, Podman और OCI रनटाइम',
  'mod-03-control-plane': 'कंट्रोल प्लेन और etcd (CKA)',
  'mod-04-scheduling': 'शेड्यूलिंग और कोटा (CKA)',
  'mod-05-workloads': 'वर्कलोड और स्केलिंग (CKA)',
  'mod-06-networking': 'K8s नेटवर्किंग और गेटवे (CKA)',
  'mod-07-storage': 'स्टोरेज, CSI और सीक्रेट्स',
  'mod-09-troubleshooting': 'समस्या निवारण और सर्विस मेश',
  'mod-10-distros-cloud': 'K3s, kind, EKS, AKS और GitOps',
  'mod-prod-sre': 'प्रोडक्शन ऑब्ज़र्वेबिलिटी और SRE',
  'mod-08-security-cks': 'क्लस्टर, ज़ीरो-ट्रस्ट और सुरक्षा (CKS)',
};

export const MODULE_ANALOGY: Record<string, BiText> = {
  'mod-linux-os': {
    en: 'Everyday analogy: Like the building manager, security keys, and power grid inside a restaurant kitchen that keeps chefs from colliding.',
    hi: 'आसान उदाहरण: किसी रेस्तरां की रसोई के मैनेजर, सुरक्षा तालों और बिजली-पानी व्यवस्था की तरह, जो हर काम को बिना टकराव के चलाता है।',
  },
  'mod-linux-net': {
    en: 'Everyday analogy: Like postal addresses, street maps, and traffic signals that guide every letter to the exact apartment door.',
    hi: 'आसान उदाहरण: डाक के पते, शहर के नक्शे और ट्रैफ़िक सिग्नल की तरह, जो हर संदेश को बिल्कुल सही दरवाज़े तक पहुँचाते हैं।',
  },
  'mod-load-balancing': {
    en: 'Everyday analogy: Like a smart bank receptionist sending customers to whichever teller counter has the shortest line—and skipping closed counters.',
    hi: 'आसान उदाहरण: एक स्मार्ट रिसेप्शनिस्ट की तरह, जो ग्राहकों को सबसे खाली काउंटर पर भेजता है और बंद काउंटर से दूर रखता है।',
  },
  'mod-01-kernel': {
    en: 'Everyday analogy: Like soundproof glass cubicles inside one office building—each team gets its own space, budget, and desk without knowing neighbors exist.',
    hi: 'आसान उदाहरण: एक ही इमारत में अलग-अलग साउंडप्रूफ़ केबिन की तरह—हर ऐप को अपनी सुरक्षित जगह और बजट मिलता है।',
  },
  'mod-02-runtimes': {
    en: 'Everyday analogy: Like standardized shipping containers that carry the exact same packaged food safely on any truck, train, or ship.',
    hi: 'आसान उदाहरण: मानकीकृत शिपिंग कंटेनरों की तरह, जो किसी भी ट्रक, ट्रेन या जहाज़ पर एक जैसा सामान सुरक्षित पहुँचाते हैं।',
  },
  'mod-03-control-plane': {
    en: 'Everyday analogy: Like an airport air-traffic control tower with a backup logbook—always remembering how many planes should be in the sky.',
    hi: 'आसान उदाहरण: एयरपोर्ट के एयर-ट्रैफ़िक कंट्रोल टावर और लॉगबुक की तरह, जो हमेशा ध्यान रखता है कि सिस्टम में क्या चल रहा है।',
  },
  'mod-04-scheduling': {
    en: 'Everyday analogy: Like a warehouse planner choosing which shelf has enough weight capacity and room before placing new cargo.',
    hi: 'आसान उदाहरण: गोदाम के प्लानर की तरह, जो नया सामान रखने से पहले देखता है कि किस रैक पर सही जगह और क्षमता है।',
  },
  'mod-05-workloads': {
    en: 'Everyday analogy: Like adding extra checkout counters during a festival sale—and smoothly upgrading cash registers without closing the store.',
    hi: 'आसान उदाहरण: त्योहार की भीड़ में अतिरिक्त कैश काउंटर खोलने और बिना दुकान बंद किए सिस्टम अपडेट करने की तरह।',
  },
  'mod-06-networking': {
    en: 'Everyday analogy: Like a company switchboard number—customers dial one helpline number and automatically reach any available agent.',
    hi: 'आसान उदाहरण: एक मुख्य हेल्पलाइन नंबर की तरह—ग्राहक एक नंबर मिलाते हैं और कॉल अपने-आप खाली एजेंट के पास जुड़ जाती है।',
  },
  'mod-07-storage': {
    en: 'Everyday analogy: Like plugging an external hard drive or locked safe into a laptop—even if the laptop is replaced, your files stay safe.',
    hi: 'आसान उदाहरण: लैपटॉप में लगने वाली एक्सटर्नल हार्ड ड्राइव और तिजोरी की तरह—मशीन बदलने पर भी आपका डेटा सुरक्षित रहता है।',
  },
  'mod-09-troubleshooting': {
    en: 'Everyday analogy: Like a car dashboard warning light and mechanic diagnostic plug that pinpoint why an engine stalled.',
    hi: 'आसान उदाहरण: कार के डैशबोर्ड पर जलने वाली चेतावनी लाइट और मैकेनिक जांच की तरह, जो तुरंत बताती है कि खराबी कहाँ है।',
  },
  'mod-10-distros-cloud': {
    en: 'Everyday analogy: Like choosing between a compact home workshop, a rented cloud factory (AWS/Azure), or an automated assembly line.',
    hi: 'आसान उदाहरण: छोटे होम-वर्कशॉप, किराए की बड़ी क्लाउड फैक्ट्री (AWS/Azure), या ऑटोमेटेड असेंबली लाइन में से सही विकल्प चुनने जैसा।',
  },
  'mod-prod-sre': {
    en: 'Everyday analogy: Like 24/7 hospital heart-rate monitors, fire drills, and smart electricity billing so nothing breaks silently or wastes money.',
    hi: 'आसान उदाहरण: 24/7 मॉनिटरिंग, इमरजेंसी बैकअप प्लान और स्मार्ट बिजली बजट की तरह, ताकि सिस्टम कभी चुपचाप बंद न हो।',
  },
  'mod-08-security-cks': {
    en: 'Everyday analogy: Like airport ID badges, baggage X-rays, and tamper-proof seals that block intruders before and during a flight.',
    hi: 'आसान उदाहरण: एयरपोर्ट के आईडी कार्ड, बैगेज एक्स-रे और सील की तरह, जो अनधिकृत प्रवेश को हर स्तर पर रोकते हैं।',
  },
};

export const LESSON_HI: Record<string, { title: string; subtitle: string }> = {
  'linux-kernel-syscalls': {
    title: 'लिनक्स कर्नेल, यूज़र स्पेस बनाम कर्नेल स्पेस और Syscalls',
    subtitle: 'जानें कि ऐप्स सीधे हार्डवेयर को क्यों नहीं छू सकते और syscall सुरक्षा के साथ मदद कैसे माँगते हैं।',
  },
  'linux-processes-signals': {
    title: 'प्रोसेस, Fork/Exec, PID 1 और Unix सिग्नल',
    subtitle: 'देखें कि एक प्रोग्राम कैसे बनता है, PID 1 क्या संभालता है, और SIGTERM व SIGKILL में क्या अंतर है।',
  },
  'linux-users-permissions-ssh': {
    title: 'यूज़र, ग्रुप, अनुमतियाँ, sudo और SSH सुरक्षा',
    subtitle: 'फाइल सुरक्षा rwx, विशेषाधिकार नियंत्रण और सुरक्षित रिमोट लॉगिन को दृश्य रूप में समझें।',
  },
  'linux-filesystem-permissions': {
    title: 'लिनक्स फाइलसिस्टम, Inodes, Mounts और systemd',
    subtitle: 'समझें कि डाइरेक्टरी ट्री, फाइल मेटाडेटा और बैकग्राउंड सेवाएँ बूट के समय कैसे काम करती हैं।',
  },
  'linux-memory-virtual-io': {
    title: 'वर्चुअल मेमोरी, Page Cache, Swap और OOM Killer',
    subtitle: 'देखें कि RAM भरने पर सिस्टम कैसे चलता रहता है और OOM Killer किसे बंद करता है।',
  },
  'linux-troubleshooting-tools': {
    title: 'लिनक्स जांच टूलकिट: ss, ps, lsof, tcpdump और dig',
    subtitle: 'नेटवर्क, प्रोसेस और खुली फाइलों की समस्या तुरंत पकड़ने वाले ज़रूरी कमांड सीखें।',
  },
  'linux-osi-tcp-ip': {
    title: 'पैकेट, ईथरनेट, IP सबनेट, CIDR और रूटिंग टेबल',
    subtitle: 'एक संदेश कैसे छोटे पैकेट में बँटकर एक कंप्यूटर से दूसरे कंप्यूटर तक रास्ता ढूँढता है।',
  },
  'linux-tcp-tls-handshake': {
    title: 'DNS रिज़ॉल्यूशन, TCP हैंडशेक, सॉकेट और TLS 1.3',
    subtitle: 'वेबसाइट खोलने के पहले मिलीसेकंड में ब्राउज़र और सर्वर के बीच क्या बातचीत होती है।',
  },
  'linux-dns-arp-bgp': {
    title: 'ARP, DHCP, DNS और इंटरनेट BGP रूटिंग',
    subtitle: 'लोकल नेटवर्क से लेकर ग्लोबल इंटरनेट राउटर तक पते कैसे खोजे और जोड़े जाते हैं।',
  },
  'linux-netns-veth-bridges': {
    title: 'नेटवर्क नेमस्पेस, veth पेयर और वर्चुअल ब्रिज',
    subtitle: 'कंटेनर के अपने अलग नेटवर्क कार्ड और केबल वास्तव में लिनक्स के अंदर कैसे बनते हैं।',
  },
  'linux-iptables-nat-ebpf': {
    title: 'Netfilter, iptables/nftables, NAT और eBPF',
    subtitle: 'लिनक्स कर्नेल के अंदर ट्रैफ़िक फ़िल्टर, पता-बदल (NAT) और आधुनिक eBPF हुक कैसे चलते हैं।',
  },
  'lb-fundamentals-l4-l7': {
    title: 'लोड बैलेंसिंग: रिवर्स प्रॉक्सी, L4 TCP बनाम L7 HTTP',
    subtitle: 'एक ट्रैफ़िक मैनेजर लाखों यूज़र अनुरोधों को कई सर्वरों में कैसे बाँटता है।',
  },
  'lb-algorithms-internals': {
    title: 'लोड बैलेंसिंग नियम: Round Robin, Weighted, Least-Conn और Hash',
    subtitle: 'समझें कि अलग-अलग एल्गोरिदम कैसे तय करते हैं कि अगला ग्राहक किस सर्वर पर जाएगा।',
  },
  'lb-health-checks-failover': {
    title: 'हेल्थ चेक, ड्रेनिंग और ऑटोमेटिक फेलओवर',
    subtitle: 'अगर कोई सर्वर खराब हो जाए तो यूज़र को बिना पता चले ट्रैफ़िक सुरक्षित सर्वर पर कैसे जाता है।',
  },
  'lb-session-tls-sticky': {
    title: 'TLS टर्मिनेशन, X-Forwarded-For और Sticky Sessions',
    subtitle: 'एन्क्रिप्शन सँभालना, यूज़र की असली पहचान बचाना और लॉगिन सेशन स्थिर रखना।',
  },
  'lb-rate-limiting-backpressure': {
    title: 'रेट लिमिटिंग, टोकन बकेट और लोड शेडिंग',
    subtitle: 'अचानक भारी ट्रैफ़िक आने पर सिस्टम को क्रैश होने से कैसे बचाया जाता है।',
  },
  'lb-global-anycast-k8s': {
    title: 'ग्लोबल लोड बैलेंसिंग: GeoDNS, BGP Anycast और क्लाउड LB',
    subtitle: 'दुनिया के अलग-अलग देशों के यूज़र को सबसे नज़दीकी डेटा सेंटर तक पहुँचाना।',
  },
  'namespaces-isolation': {
    title: 'नेमस्पेस और प्रोसेस आइसोलेशन',
    subtitle: 'एक ही मशीन पर कई ऐप्स को अलग-अलग दुनिया में कैसे चलाया जाता है।',
  },
  'cgroups-limits': {
    title: 'Cgroups v2, CPU कोटा और OOMKilled',
    subtitle: 'हर कंटेनर को CPU और मेमोरी का पक्का बजट देना ताकि एक ऐप दूसरे को धीमा न करे।',
  },
  'overlayfs-layers': {
    title: 'OverlayFS और कॉपी-ऑन-राइट लेयर्स',
    subtitle: 'कंटेनर इमेज डिस्क की जगह कैसे बचाती हैं और कुछ ही सेकंड में कैसे शुरू होती हैं।',
  },
  'capabilities-seccomp-apparmor': {
    title: 'Capabilities, Seccomp BPF और AppArmor',
    subtitle: 'कंटेनर की शक्तियों को सीमित रखना ताकि कोई बग पूरे सर्वर को नुकसान न पहुँचा सके।',
  },
  'docker-vs-podman': {
    title: 'Docker Daemon बनाम Podman Daemonless संरचना',
    subtitle: 'केंद्रीय मैनेजर (Docker) और बिना बैकग्राउंड डेमन (Podman) के कंटेनर चलाने का अंतर।',
  },
  'oci-lifecycle': {
    title: 'OCI इमेज मानक, रजिस्ट्री पुल और कंटेनर जीवनचक्र',
    subtitle: 'कोड पैकेज डाउनलोड होने से लेकर चलने और बंद होने तक की पूरी यात्रा।',
  },
  'buildkit-multistage': {
    title: 'BuildKit कैशिंग और मल्टी-स्टेज हल्की इमेज',
    subtitle: 'तेज़ बिल्ड और छोटे, सुरक्षित प्रोडक्शन कंटेनर बनाने का तरीका।',
  },
  'container-networking-volumes': {
    title: 'कंटेनर ब्रिज नेटवर्क, DNS और वॉल्यूम',
    subtitle: 'कंटेनरों की आपसी बातचीत और डेटा को स्थायी रूप से सहेजने की विधि।',
  },
  'kubectl-apply-anatomy': {
    title: 'kubectl apply के पीछे की पूरी कहानी',
    subtitle: 'एक कमांड चलाने पर API Server, सुरक्षा जांच और etcd डेटाबेस में क्या होता है।',
  },
  'etcd-raft-backup-restore': {
    title: 'etcd Raft कोरम, स्नैपशॉट और रिकवरी',
    subtitle: 'क्लस्टर की याददाश्त (etcd) कैसे बहुमत से सुरक्षित रहती है और बैकअप कैसे काम करता है।',
  },
  'reconciliation-loop': {
    title: 'कंट्रोलर्स और सेल्फ-हीलिंग रिकंसिलिएशन लूप',
    subtitle: 'कुबरनेटीस हमेशा आपकी चाही गई स्थिति और वास्तविक स्थिति का मिलान कैसे करता रहता है।',
  },
  'cluster-bootstrap-kubeadm-upgrades': {
    title: 'kubeadm क्लस्टर सेटअप और बिना रुकावट अपग्रेड',
    subtitle: 'बिना सेवा बंद किए पूरे क्लस्टर को नए वर्ज़न पर सुरक्षित रूप से अपग्रेड करने का क्रम।',
  },
  'scheduler-placement': {
    title: 'kube-scheduler: फ़िल्टरिंग, स्कोरिंग और बाइंडिंग',
    subtitle: 'शेड्यूलर कैसे चुनता है कि नए ऐप (Pod) के लिए कौन-सा सर्वर सबसे बेहतर है।',
  },
  'taints-tolerations-affinity': {
    title: 'Taints, Tolerations, NodeSelector और Affinity',
    subtitle: 'किसी विशेष सर्वर पर ऐप्स को भेजने या रोकने के नियम कैसे काम करते हैं।',
  },
  'topology-spread-priority': {
    title: 'टोपोलॉजी स्प्रेड, प्राथमिकता और PodDisruptionBudgets',
    subtitle: 'ऐप्स को अलग-अलग ज़ोन में फैलाना और ज़रूरी सेवाओं को हमेशा चालू रखना।',
  },
  'resource-quotas-limitranges': {
    title: 'मल्टी-टेनेंसी: नेमस्पेस, ResourceQuotas और LimitRanges',
    subtitle: 'एक टीम को दूसरी टीम के क्लस्टर संसाधन खत्म करने से रोकने का तरीका।',
  },
  'worker-node-internals': {
    title: 'वर्कर नोड की आंतरिक संरचना: kubelet, CRI और Pause सैंडबॉक्स',
    subtitle: 'एक सर्वर के अंदर Pod वास्तव में किन छोटे हिस्सों से मिलकर बनता है।',
  },
  'pod-scaling-replicasets': {
    title: 'लीनियर पॉड स्केलिंग और ReplicaSet समन्वय',
    subtitle: 'माँग बढ़ने पर नए पॉड कैसे जुड़ते हैं और काम कम होने पर सुरक्षित रूप से घटते हैं।',
  },
  'rolling-updates': {
    title: 'बिना रुकावट रोलिंग अपडेट और तुरंत रोलबैक',
    subtitle: 'ग्राहकों को बिना एरर दिखाए ऐप का नया वर्ज़न कैसे लाइव किया जाता है।',
  },
  'statefulsets-daemonsets-jobs': {
    title: 'StatefulSets, DaemonSets, Jobs और CronJobs',
    subtitle: 'डेटाबेस, हर नोड पर चलने वाले एजेंट और तय समय पर चलने वाले कार्यों के सही टूल।',
  },
  'hpa-cluster-autoscaling': {
    title: 'HPA, VPA, Cluster Autoscaler और Karpenter',
    subtitle: 'ट्रैफ़िक बढ़ने पर अपने-आप नए पॉड और नए क्लाउड सर्वर जोड़ना।',
  },
  'cni-pod-networking': {
    title: 'CNI नेटवर्किंग: veth, VXLAN, BGP और Cilium eBPF',
    subtitle: 'एक सर्वर के पॉड से दूसरे सर्वर के पॉड तक डेटा पैकेट कैसे पहुँचता है।',
  },
  'services-kubeproxy-coredns': {
    title: 'Services, EndpointSlices और kube-proxy DNAT',
    subtitle: 'वर्चुअल सर्विस पता हमेशा सही और स्वस्थ पॉड तक ट्रैफ़िक कैसे मोड़ता है।',
  },
  'k8s-lb-ingress-traffic': {
    title: 'पूरा ट्रैफ़िक सफ़र: ब्राउज़र → Cloud LB → Ingress → Pod',
    subtitle: 'क्लिक करने से लेकर कंटेनर के जवाब देने तक के सभी 6 चरणों का एक साथ दृश्य।',
  },
  'ingress-gateway-api': {
    title: 'Ingress बनाम आधुनिक Kubernetes Gateway API',
    subtitle: 'वेबसाइट के रास्तों, HTTPS सुरक्षा और आधुनिक ट्रैफ़िक नियमों का संचालन।',
  },
  'dns-service-discovery': {
    title: 'CoreDNS आंतरिक प्रणाली, Search Paths और ndots:5',
    subtitle: 'नाम से सेवाओं को खोजना (जैसे "db") कुबरनेटीस के अंदर कैसे काम करता है।',
  },
  'network-policies': {
    title: 'ज़ीरो-ट्रस्ट NetworkPolicies (Ingress, Egress और DNS)',
    subtitle: 'क्लस्टर में केवल ज़रूरी सेवाओं के बीच बातचीत की अनुमति देने वाला फ़ायरवॉल।',
  },
  'volumes-pv-pvc-csi': {
    title: 'Volumes, PV/PVC जीवनचक्र और CSI डायनेमिक स्टोरेज',
    subtitle: 'पॉड बंद होने या बदलने पर भी डेटा डिस्क को सुरक्षित कैसे जोड़ा जाता है।',
  },
  'configmaps-secrets-projected': {
    title: 'ConfigMaps, Secrets और etcd एन्क्रिप्शन',
    subtitle: 'सेटिंग्स और पासवर्ड को कोड से अलग और एन्क्रिप्टेड रखने का सही तरीका।',
  },
  'volume-snapshots-reclaim': {
    title: 'वॉल्यूम सुरक्षा नीति, लाइव विस्तार और स्नैपशॉट',
    subtitle: 'गलती से डेटा मिटने से बचाना और चलते हुए स्टोरेज का आकार बढ़ाना।',
  },
  'pod-probes-crashloop': {
    title: 'Probes (Startup/Readiness/Liveness), CrashLoop और डिबगिंग',
    subtitle: 'खराब ऐप्स की पहचान करना, CrashLoopBackOff ठीक करना और लाइव जांच करना।',
  },
  'node-controlplane-troubleshooting': {
    title: 'Node NotReady और टूटे हुए कंट्रोल प्लेन की मरम्मत',
    subtitle: 'जब नोड या API Server बंद हो जाए तो असली इंजीनियर की तरह क्लस्टर वापस लाना।',
  },
  'cilium-ebpf-service-mesh': {
    title: 'सर्विस मेश: साइडकार mTLS बनाम आधुनिक Cilium Ambient',
    subtitle: 'सेवाओं के बीच अपने-आप एन्क्रिप्शन और बिना अतिरिक्त बोझ के ट्रैफ़िक नियंत्रण।',
  },
  'k3s-vs-kind': {
    title: 'हल्के डिस्ट्रो: K3s बनाम kind बनाम Minikube',
    subtitle: 'लैपटॉप पर सीखने और एज डिवाइस पर चलाने के लिए छोटे कुबरनेटीस संस्करण।',
  },
  'eks-vs-aks-cloud': {
    title: 'प्रबंधित क्लाउड: AWS EKS बनाम Azure AKS',
    subtitle: 'क्लाउड कंपनियाँ क्या खुद संभालती हैं और इंजीनियरों को क्या संभालना होता है।',
  },
  'gitops-helm-operators': {
    title: 'Helm, Kustomize, Operators और GitOps (ArgoCD)',
    subtitle: 'मैनुअल कमांड के बजाय Git से अपने-आप पूरे क्लस्टर को अपडेट रखना।',
  },
  'observability-metrics-logs-traces': {
    title: 'ऑब्ज़र्वेबिलिटी: मेट्रिक्स, लॉग और डिस्ट्रिब्यूटेड ट्रेस',
    subtitle: 'पूरे सिस्टम की सेहत, गति और गड़बड़ियों को एक जगह लाइव देखना।',
  },
  'multi-cluster-dr-failover': {
    title: 'मल्टी-क्लस्टर HA, DR और सक्रिय फेलओवर',
    subtitle: 'पूरा डेटा सेंटर बंद होने पर भी ऐप को दूसरे शहर/क्षेत्र में तुरंत चलाए रखना।',
  },
  'finops-capacity-rightsizing': {
    title: 'FinOps, बिन-पैकिंग और क्लाउड लागत नियंत्रण',
    subtitle: 'बेकार पड़े सर्वर संसाधनों को बचाकर प्रदर्शन और बजट दोनों को संतुलित रखना।',
  },
  'production-readiness-architecture': {
    title: 'संपूर्ण प्रोडक्शन आर्किटेक्चर: कर्नेल से ग्लोबल एज तक',
    subtitle: 'शुरू से अंत तक हर परत को एक साथ जुड़ते हुए देखने का अंतिम मास्टर पाठ।',
  },
  'rbac-serviceaccounts': {
    title: 'RBAC, न्यूनतम-अधिकार ServiceAccounts और टोकन सुरक्षा',
    subtitle: 'किस यूज़र या ऐप को क्लस्टर में क्या करने की अनुमति है — सख्त नियंत्रण।',
  },
  'api-server-hardening-tls': {
    title: 'API Server सुरक्षा, CIS kube-bench और TLS प्रमाणपत्र',
    subtitle: 'क्लस्टर के मुख्य दरवाज़े को सुरक्षित करना और डिजिटल प्रमाणपत्रों का नवीनीकरण।',
  },
  'pod-security-admission': {
    title: 'Pod Security Admission (PSA), CEL और OPA नीतियाँ',
    subtitle: 'असुरक्षित रूट कंटेनरों को क्लस्टर में प्रवेश करने से पहले ही रोक देना।',
  },
  'supply-chain-sbom-cosign': {
    title: 'सप्लाई चेन सुरक्षा: Digests, Trivy, SBOM और Cosign',
    subtitle: 'सिर्फ़ जाँची हुई और डिजिटल हस्ताक्षर वाली सुरक्षित कंटेनर इमेज ही चलाना।',
  },
  'runtime-security-falco-sandboxes': {
    title: 'ऑडिट लॉग, Falco eBPF और gVisor / Kata सैंडबॉक्स',
    subtitle: 'चलते हुए कंटेनर में संदिग्ध गतिविधि तुरंत पकड़ना और सैंडबॉक्स में अलग रखना।',
  },
  'secrets-kms-vault-external-secrets': {
    title: 'सीक्रेट्स प्रबंधन: KMS v2, Vault और External Secrets',
    subtitle: 'पासवर्ड और API कुंजियों को हार्डवेयर एन्क्रिप्शन और समयबद्ध लीज़ से सुरक्षित रखना।',
  },
  'zero-trust-spiffe-mtls-egress': {
    title: 'ज़ीरो-ट्रस्ट: SPIFFE/SPIRE mTLS और Egress फ़ायरवॉल',
    subtitle: 'हर ऐप को क्रिप्टोग्राफ़िक पहचान देना और बाहर जाने वाले ट्रैफ़िक को नियंत्रित करना।',
  },
  'incident-response-forensics-k8s': {
    title: 'इंसिडेंट रिस्पॉन्स, लाइव रोकथाम और फ़ोरेंसिक जांच',
    subtitle: 'सुरक्षा उल्लंघन होने पर सबूत बचाते हुए हमलावर को तुरंत अलग करने की प्रक्रिया।',
  },
};

export const UI_TEXT = {
  brand: { en: 'Built to Orchestrate', hi: 'Built to Orchestrate' },
  nav: {
    explore: { en: 'Explore', hi: 'प्लेटफ़ॉर्म' },
    learn: { en: 'Lessons', hi: 'पाठ्यक्रम' },
    lab: { en: 'Live Labs', hi: 'लाइव लैब' },
    compare: { en: 'Compare', hi: 'तुलना' },
    cheatsheets: { en: 'Cheatsheets', hi: 'चीटशीट' },
  },
  topBar: {
    search: { en: 'Search', hi: 'खोजें' },
    switchToHindi: { en: 'हिन्दी', hi: 'English' },
    switchLangAria: {
      en: 'Convert text to Hindi',
      hi: 'Convert text to English',
    },
    lightMode: { en: 'Switch to light mode', hi: 'लाइट मोड पर जाएँ' },
    darkMode: { en: 'Switch to dark mode', hi: 'डार्क मोड पर जाएँ' },
    toggleNav: { en: 'Toggle course navigation', hi: 'पाठ्यक्रम सूची खोलें' },
  },
  explore: {
    kicker: {
      en: 'Visual Systems & Cloud Platform · 14 Modules · 65 Interactive Lessons',
      hi: 'विज़ुअल सिस्टम प्लेटफ़ॉर्म · 14 मॉड्यूल · 65 इंटरैक्टिव पाठ',
    },
    heroTitle: {
      en: 'See How Modern Apps, Networks & Kubernetes Actually Run.',
      hi: 'आधुनिक ऐप्स, नेटवर्क और कुबरनेटीस कैसे चलते हैं, लाइव देखें।',
    },
    heroSubtitleSimple: {
      en: 'No confusing jargon required. Watch animated shipping-container analogies and visual flows that explain how websites stay fast, safe, and online—even when servers break.',
      hi: 'बिना कठिन शब्दों के समझें। सरल एनिमेटेड चित्रों से देखें कि वेबसाइटें कैसे तेज़, सुरक्षित और हमेशा ऑनलाइन रहती हैं।',
    },
    heroSubtitleTech: {
      en: 'Step through 65 interactive isometric lessons and 2 live browser simulators—from Linux syscalls, TCP/IP, and L4/L7 load balancing to OCI runtimes, etcd Raft, CKA, and CKS security.',
      hi: 'लिनक्स कर्नेल, TCP/IP, लोड बैलेंसिंग, Docker/Podman, etcd Raft और CKA/CKS सुरक्षा तक 65 इंटरैक्टिव पाठ व 2 लाइव लैब।',
    },
    audienceSimple: { en: 'New to Tech (Simple Analogies)', hi: 'शुरुआती (सरल उदाहरण)' },
    audienceTech: { en: 'Engineers (Linux · Docker · K8s)', hi: 'इंजीनियर (Linux · Docker · K8s)' },
    ctaStart: { en: 'Start Guided Lessons', hi: 'पाठ्यक्रम शुरू करें' },
    ctaResume: { en: 'Continue Lesson', hi: 'जारी रखें' },
    ctaLab: { en: 'Try Live Simulator', hi: 'लाइव सिमुलेटर चलाएँ' },
    heroCaptionSimple: {
      en: 'Interactive Doodle: Click boats to send traffic, +App to scale, or Crash to watch auto-heal!',
      hi: 'इंटरैक्टिव डूडल: ट्रैफ़िक के लिए नाव पर क्लिक करें, +ऐप जोड़ें या क्रैश दबाएँ!',
    },
    heroCaptionTech: {
      en: 'Interactive Orchestrator Doodle: Dispatch L7 traffic, scale replicas, and test self-healing live.',
      hi: 'इंटरैक्टिव डूडल: लाइव ट्रैफ़िक भेजें, रेप्लिका बढ़ाएँ और सेल्फ-हीलिंग देखें।',
    },
    destinationsHeading: {
      en: 'Explore the Whole Platform in One Glance',
      hi: 'पूरा प्लेटफ़ॉर्म एक नज़र में देखें',
    },
    destinationsSub: {
      en: 'Jump straight into the part that fits what you want to learn or test right now.',
      hi: 'जो हिस्सा आप अभी सीखना या आज़माना चाहते हैं, सीधे वहाँ जाएँ।',
    },
    pillars: {
      lessonsTitle: { en: '01. Visual Lessons (65)', hi: '01. विज़ुअल पाठ (65)' },
      lessonsDescSimple: {
        en: 'Step-by-step animated diagrams with everyday analogies—no terminal or coding setup needed.',
        hi: 'आसान उदाहरणों के साथ चरण-दर-चरण एनिमेटेड चित्र—किसी कोडिंग सेटअप की ज़रूरत नहीं।',
      },
      lessonsDescTech: {
        en: '65 isometric lessons spanning Linux internals, networking, containers, CKA workloads, and CKS security.',
        hi: 'लिनक्स, नेटवर्किंग, कंटेनर, CKA वर्कलोड और CKS सुरक्षा पर 65 इंटरैक्टिव आइसोमेट्रिक पाठ।',
      },
      lessonsCta: { en: 'Open Visual Lessons', hi: 'पाठ खोलें' },

      labsTitle: { en: '02. Live Interactive Labs', hi: '02. लाइव इंटरैक्टिव लैब' },
      labsDescSimple: {
        en: 'Click buttons to add app copies, crash a server, and watch the system heal itself in real time.',
        hi: 'बटन दबाकर नए ऐप जोड़ें, सर्वर बंद करके देखें और सिस्टम को खुद ठीक होते देखें।',
      },
      labsDescTech: {
        en: 'Browser-native K8s Cluster & L4/L7 Load Balancer simulators with OOMKill, node drain, and consistent hashing.',
        hi: 'K8s क्लस्टर और L4/L7 लोड बैलेंसर सिमुलेटर—स्केलिंग, OOMKill और रोलिंग अपडेट के साथ।',
      },
      labsCta: { en: 'Launch Live Labs', hi: 'लैब चलाएँ' },

      compareTitle: { en: '03. Platform Comparator', hi: '03. प्लेटफ़ॉर्म तुलना' },
      compareDescSimple: {
        en: 'Understand why companies choose Docker, Kubernetes, or AWS/Azure clouds—compared in plain tables.',
        hi: 'जानें कि कंपनियाँ Docker, Kubernetes या AWS/Azure में से किसे और क्यों चुनती हैं।',
      },
      compareDescTech: {
        en: 'Side-by-side execution stack trace across Docker, Podman, containerd, K8s, K3s, kind, EKS, and AKS.',
        hi: 'Docker, Podman, containerd, K8s, K3s, kind, EKS और AKS की परत-दर-परत तुलना।',
      },
      compareCta: { en: 'Compare 8 Engines', hi: 'तुलना देखें' },

      cheatTitle: { en: '04. Cheatsheets & Quiz', hi: '04. चीटशीट और क्विज़' },
      cheatDescSimple: {
        en: 'Quick reference cards and friendly multiple-choice checks to confirm what you understood.',
        hi: 'त्वरित रेफ़रेंस कार्ड और सरल प्रश्नोत्तरी ताकि आप अपनी समझ परख सकें।',
      },
      cheatDescTech: {
        en: 'Production CLI recipes for ss, tcpdump, docker, kubectl, CKA & CKS debugging plus scenario quizzes.',
        hi: 'प्रोडक्शन CLI कमांड्स (Linux, Docker, kubectl, CKA/CKS) और अभ्यास प्रश्नोत्तरी।',
      },
      cheatCta: { en: 'Open Cheatsheets', hi: 'चीटशीट खोलें' },
    },
    tracksHeading: {
      en: '4 Guided Learning Paths (Beginner to Production)',
      hi: '4 चरणबद्ध सीखने के मार्ग (शुरुआती से प्रोडक्शन तक)',
    },
    tracksSub: {
      en: 'Pick any track below to jump right in. Every module includes an everyday analogy alongside technical depth.',
      hi: 'नीचे से कोई भी मार्ग चुनें। हर मॉड्यूल में सरल उदाहरण के साथ तकनीकी जानकारी भी है।',
    },
    startTrack: { en: 'Start Track', hi: 'मार्ग शुरू करें' },
    lessonsUnit: { en: 'lessons', hi: 'पाठ' },
    modulesUnit: { en: 'modules', hi: 'मॉड्यूल' },
    footerCredit: {
      en: 'Built by Ayush Trivedi · Free & Open Source (Apache-2.0)',
      hi: 'Ayush Trivedi द्वारा निर्मित · मुफ़्त और ओपन सोर्स (Apache-2.0)',
    },
    footerViewOnGithub: { en: 'View on GitHub', hi: 'GitHub पर देखें' },
  },
  sidebar: {
    curriculum: { en: 'Curriculum', hi: 'पाठ्यक्रम' },
    levelSpan: { en: 'Beginner → Advanced', hi: 'शुरुआती → उन्नत' },
    lessonsCount: { en: 'lessons', hi: 'पाठ' },
    courseProgress: { en: 'Course Progress', hi: 'कोर्स प्रगति' },
    resetProgress: { en: 'Reset Course Progress', hi: 'प्रगति रीसेट करें' },
  },
  learn: {
    backToOverview: { en: 'All Tracks', hi: 'सभी मार्ग' },
    hideSidebar: { en: 'Hide Sidebar', hi: 'सूची छिपाएँ' },
    showSidebar: { en: 'Show Curriculum', hi: 'पाठ्यक्रम दिखाएँ' },
    lessonOf: { en: 'Lesson', hi: 'पाठ' },
    of: { en: 'of', hi: '/' },
    min: { en: 'min', hi: 'मिनट' },
    share: { en: 'Share', hi: 'शेयर' },
    copied: { en: 'Copied', hi: 'कॉपी हुआ' },
    inspectOn: { en: 'Inspect Internals On:', hi: 'प्लेटफ़ॉर्म चुनें:' },
    simpleAnalogyLabel: { en: 'In Simple Words', hi: 'आसान भाषा में' },
    showAnalogy: { en: 'Show Simple Analogy', hi: 'आसान उदाहरण देखें' },
    hideAnalogy: { en: 'Hide Simple Analogy', hi: 'उदाहरण छिपाएँ' },
    inThisLesson: { en: 'In this lesson', hi: 'इस पाठ के चरण' },
    step: { en: 'Step', hi: 'चरण' },
    keyIdea: { en: 'Key Idea', hi: 'मुख्य बात' },
    whatChanged: { en: 'What Changed', hi: 'क्या बदला' },
    internalsNote: { en: 'Internals Note', hi: 'आंतरिक विवरण' },
    youWillLearn: { en: 'You’ll learn', hi: 'आप क्या सीखेंगे' },
    back: { en: 'Back', hi: 'पीछे' },
    next: { en: 'Next', hi: 'आगे' },
    nextLesson: { en: 'Next Lesson', hi: 'अगला पाठ' },
    courseCompleted: { en: 'Course Completed', hi: 'कोर्स पूर्ण हुआ' },
    shortcutsHint: {
      en: '← → step · R replay · Space pause',
      hi: '← → चरण · R रीप्ले · Space रोकें',
    },
    copy: { en: 'Copy', hi: 'कॉपी' },
    autoPlay: { en: 'Auto-Play', hi: 'ऑटो-प्ले' },
    playing: { en: 'Playing', hi: 'चल रहा है' },
    replay: { en: 'Replay', hi: 'रीप्ले' },
    pause: { en: 'Pause', hi: 'रोकें' },
    resume: { en: 'Resume', hi: 'जारी रखें' },
    autoFit: { en: 'Auto', hi: 'ऑटो' },
    fullDiagram: { en: 'Interactive Isometric Architecture Diagram', hi: 'इंटरैक्टिव आइसोमेट्रिक आर्किटेक्चर चित्र' },
    close: { en: 'Close', hi: 'बंद करें' },
  },
  compare: {
    kicker: { en: 'Architecture Comparator · 8 Engines & Distributions', hi: 'आर्किटेक्चर तुलना · 8 इंजन और डिस्ट्रो' },
    title: { en: 'Compare Container Runtimes & Kubernetes Distros', hi: 'कंटेनर रनटाइम और कुबरनेटीस डिस्ट्रो की तुलना करें' },
    subtitle: {
      en: 'Inspect how Docker, Podman, containerd, Kubernetes, K3s, kind, AWS EKS, and Azure AKS differ layer by layer — and trace a live workload execution side by side.',
      hi: 'देखें कि Docker, Podman, containerd, Kubernetes, K3s, kind, AWS EKS और Azure AKS परत-दर-परत कैसे अलग हैं — और लाइव वर्कलोड ट्रेस करें।',
    },
    traceFlow: { en: 'Trace Workload Flow', hi: 'वर्कलोड ट्रेस चलाएँ' },
    tracing: { en: 'Tracing Execution…', hi: 'ट्रेस चल रहा है…' },
    reset: { en: 'Reset', hi: 'रीसेट' },
    openInLab: { en: 'Open in Lab', hi: 'लैब में खोलें' },
    leftLabel: { en: 'Left:', hi: 'बायाँ:' },
    rightLabel: { en: 'Right:', hi: 'दायाँ:' },
    stackHeading: { en: 'Internal Execution Stack', hi: 'आंतरिक निष्पादन परतें' },
    totalTrace: { en: 'Total Trace:', hi: 'कुल समय:' },
    matrixHeading: { en: 'Internals Matrix:', hi: 'आंतरिक तुलना तालिका:' },
    dimension: { en: 'Dimension', hi: 'पहलू' },
    containerEngine: { en: 'Container Engine', hi: 'कंटेनर इंजन' },
    k8sDistro: { en: 'Kubernetes Distribution', hi: 'कुबरनेटीस वितरण' },
    activePrefix: { en: 'Active:', hi: 'सक्रिय:' },
    dimensions: {
      controlPlane: { en: 'Control Plane / Engine', hi: 'कंट्रोल प्लेन / इंजन' },
      backingStore: { en: 'Backing State / Storage', hi: 'स्टेट और स्टोरेज' },
      runtime: { en: 'OCI Container Runtime', hi: 'OCI कंटेनर रनटाइम' },
      networking: { en: 'Networking & CNI', hi: 'नेटवर्किंग और CNI' },
      memory: { en: 'Memory Footprint', hi: 'मेमोरी उपयोग' },
      security: { en: 'Security Model', hi: 'सुरक्षा मॉडल' },
      bestFor: { en: 'Best Suited For', hi: 'किसके लिए उपयुक्त' },
      tradeoffs: { en: 'Key Tradeoffs', hi: 'मुख्य सीमाएँ' },
    },
  },
  lab: {
    clusterTab: { en: 'Kubernetes Cluster Lab', hi: 'कुबरनेटीस क्लस्टर लैब' },
    lbTab: { en: 'Load Balancer Lab', hi: 'लोड बैलेंसर लैब' },
    kickerCluster: { en: 'Interactive Reconciliation & Self-Healing Simulator', hi: 'इंटरैक्टिव सेल्फ-हीलिंग और क्लस्टर सिमुलेटर' },
    kickerLb: { en: 'Interactive L4/L7 Traffic Routing & Failover Simulator', hi: 'इंटरैक्टिव L4/L7 ट्रैफ़िक रूटिंग और फेलओवर सिमुलेटर' },
    titleCluster: { en: 'Live Cluster Orchestration Lab', hi: 'लाइव क्लस्टर ऑर्केस्ट्रेशन लैब' },
    titleLb: { en: 'Live Load Balancer Lab', hi: 'लाइव लोड बैलेंसर लैब' },
    subtitleCluster: {
      en: 'Scale replicas, inject Pod OOMKills, cordon/fail nodes, or trigger rolling updates — and watch the control plane reconcile live.',
      hi: 'पॉड स्केल करें, OOMKill त्रुटि डालें, नोड बंद करें या रोलिंग अपडेट चलाएँ — और कंट्रोल प्लेन को खुद ठीक करते देखें।',
    },
    subtitleLb: {
      en: 'Switch algorithms, send burst traffic, adjust weights, or knock out a backend server to watch real-time routing and failover.',
      hi: 'रूटिंग एल्गोरिदम बदलें, ट्रैफ़िक भेजें, वज़न बदलें या कोई सर्वर बंद करके लाइव फेलओवर देखें।',
    },
  },
  cheatsheets: {
    kicker: { en: 'Field Reference & Internals Mastery Check', hi: 'त्वरित कमांड गाइड और अभ्यास परीक्षा' },
    title: { en: 'Cheatsheets & Scenario Practice', hi: 'चीटशीट और परिदृश्य अभ्यास' },
    subtitle: {
      en: 'Production CLI recipes for Linux, Networking, Load Balancing, Docker, Podman, kubectl, K3s, kind, EKS, and AKS — paired with hands-on internals checks.',
      hi: 'लिनक्स, नेटवर्किंग, लोड बैलेंसिंग, Docker, Podman, kubectl और क्लाउड के ज़रूरी कमांड्स और अभ्यास प्रश्न।',
    },
    all: { en: 'All', hi: 'सभी' },
    copy: { en: 'Copy', hi: 'कॉपी' },
    copied: { en: 'Copied', hi: 'कॉपी हुआ' },
    note: { en: 'Note:', hi: 'नोट:' },
    practiceTitle: { en: 'Internals Scenario Practice', hi: 'प्रैक्टिस प्रश्नोत्तरी' },
    score: { en: 'Score:', hi: 'स्कोर:' },
    answered: { en: 'answered', hi: 'उत्तर दिए' },
    resetQuiz: { en: 'Reset Quiz', hi: 'क्विज़ रीसेट करें' },
    question: { en: 'Question', hi: 'प्रश्न' },
    confirmed: { en: '✓ Confirmed: ', hi: '✓ सही उत्तर: ' },
    why: { en: 'Why: ', hi: 'व्याख्या: ' },
  },
  search: {
    placeholder: {
      en: 'Search etcd, cgroups, Podman, K3s, kind, EKS, OOMKilled…',
      hi: 'खोजें: etcd, cgroups, Podman, K3s, EKS, OOMKilled…',
    },
    empty: {
      en: 'No matching lessons, platforms, or commands found.',
      hi: 'कोई मेल खाता हुआ पाठ, प्लेटफ़ॉर्म या कमांड नहीं मिला।',
    },
  },
  doodle: {
    badge: { en: 'Interactive Harbor Doodle', hi: 'इंटरैक्टिव हार्बर डूडल' },
    towerLabel: { en: 'Control Tower', hi: 'कंट्रोल टावर' },
    dockA: { en: 'Dock A', hi: 'डॉक A' },
    dockB: { en: 'Dock B', hi: 'डॉक B' },
    sendTraffic: { en: 'Send Traffic', hi: 'ट्रैफ़िक भेजें' },
    addApp: { en: '+1 App', hi: '+1 ऐप' },
    crashOne: { en: 'Crash!', hi: 'क्रैश!' },
    reset: { en: 'Reset', hi: 'रीसेट' },
    statusReady: { en: 'All containers running smoothly', hi: 'सभी कंटेनर स्वस्थ चल रहे हैं' },
    statusTraffic: { en: 'Routing visitor packet to healthy dock', hi: 'यातायात स्वस्थ डॉक पर भेजा गया' },
    statusScaled: { en: 'Crane lowered a new app replica', hi: 'क्रेन ने नया ऐप कंटेनर उतारा' },
    statusCrash: { en: 'Container crashed! Control Tower auto-healing…', hi: 'कंटेनर बंद! कंट्रोल टावर ठीक कर रहा है…' },
    statusHealed: { en: 'Self-healed! Backup container online', hi: 'खुद ठीक हो गया! नया कंटेनर चालू' },
    requestsServed: { en: 'Served', hi: 'सफल' },
  },
  preloader: {
    booting: { en: 'Warming orchestrator harbor…', hi: 'सिस्टम तैयार हो रहा है…' },
    ready: { en: 'Harbor online', hi: 'तैयार' },
    skip: { en: 'Skip', hi: 'छोड़ें' },
  },
} as const;

const TERM_GLOSSARY_HI: Array<[RegExp, string]> = [
  [/\bUser Space\b/gi, 'यूज़र स्पेस (User Space)'],
  [/\bKernel Space\b/gi, 'कर्नेल स्पेस (Kernel Space)'],
  [/\bControl Plane\b/gi, 'कंट्रोल प्लेन'],
  [/\bWorker Node(s)?\b/gi, 'वर्कर नोड$1'],
  [/\bLoad Balancer\b/gi, 'लोड बैलेंसर'],
  [/\bReverse Proxy\b/gi, 'रिवर्स प्रॉक्सी'],
  [/\bContainer(s)?\b/gi, 'कंटेनर'],
  [/\bNamespace(s)?\b/gi, 'नेमस्पेस'],
  [/\bCluster\b/gi, 'क्लस्टर'],
  [/\bPod(s)?\b/g, 'पॉड'],
  [/\bNode(s)?\b/g, 'नोड'],
  [/\bTraffic\b/gi, 'ट्रैफ़िक'],
  [/\bRequest(s)?\b/gi, 'अनुरोध'],
  [/\bResponse\b/gi, 'जवाब'],
  [/\bMemory\b/gi, 'मेमोरी'],
  [/\bStorage\b/gi, 'स्टोरेज'],
  [/\bSecurity\b/gi, 'सुरक्षा'],
  [/\bNetwork(ing)?\b/gi, 'नेटवर्क'],
  [/\bHealth Check(s)?\b/gi, 'हेल्थ चेक'],
  [/\bFailover\b/gi, 'फेलओवर'],
  [/\bRolling Update(s)?\b/gi, 'रोलिंग अपडेट'],
  [/\bRollback\b/gi, 'रोलबैक'],
  [/\bAutoscaling\b/gi, 'ऑटो-स्केलिंग'],
  [/\bProcess(es)?\b/gi, 'प्रोसेस'],
  [/\bPacket(s)?\b/gi, 'डेटा पैकेट'],
  [/\bCertificate(s)?\b/gi, 'प्रमाणपत्र'],
  [/\bEncryption\b/gi, 'एन्क्रिप्शन'],
];

const PHRASE_MAP_HI: Array<[RegExp, string]> = [
  [/^In this step,?\s*/i, 'इस चरण में, '],
  [/^When you run\b/i, 'जब आप चलाते हैं'],
  [/^When a user\b/i, 'जब कोई यूज़र'],
  [/^When a\b/i, 'जब एक'],
  [/^Think of\b/i, 'इसे ऐसे समझें:'],
  [/^Unlike\b/i, 'इसके विपरीत,'],
  [/^Instead of\b/i, 'इसके बजाय कि'],
  [/^Without\b/i, 'बिना'],
  [/^Every\b/i, 'प्रत्येक'],
  [/^Always\b/i, 'हमेशा'],
  [/^Never\b/i, 'कभी नहीं'],
  [/\bis created\b/gi, 'बनता है'],
  [/\bare created\b/gi, 'बनते हैं'],
  [/\bis stored in\b/gi, 'में सहेजा जाता है'],
  [/\bautomatically\b/gi, 'अपने-आप'],
  [/\bimmediately\b/gi, 'तुरंत'],
  [/\bzero downtime\b/gi, 'बिना किसी रुकावट (zero downtime)'],
  [/\bwithout downtime\b/gi, 'बिना सेवा रुके'],
  [/\bin real time\b/gi, 'रियल-टाइम में'],
  [/\bside by side\b/gi, 'साथ-साथ'],
  [/\bfor example\b/gi, 'उदाहरण के लिए'],
  [/\bbecause\b/gi, 'क्योंकि'],
  [/\btherefore\b/gi, 'इसलिए'],
  [/\bhowever\b/gi, 'हालाँकि'],
  [/\bprevents\b/gi, 'रोकता है'],
  [/\bensures\b/gi, 'सुनिश्चित करता है'],
  [/\ballows\b/gi, 'अनुमति देता है'],
  [/\broutes\b/gi, 'रूट करता है'],
  [/\bwatches\b/gi, 'निगरानी करता है'],
  [/\bschedules\b/gi, 'शेड्यूल करता है'],
  [/\brestarts\b/gi, 'पुनः शुरू करता है'],
  [/\bevicted\b/gi, 'हटा दिया जाता है'],
  [/\bterminated\b/gi, 'बंद किया जाता है'],
  [/\bblocked\b/gi, 'रोका गया'],
  [/\ballowed\b/gi, 'अनुमत'],
  [/\bhealthy\b/gi, 'स्वस्थ'],
  [/\bunhealthy\b/gi, 'अस्वस्थ'],
  [/\bfailed\b/gi, 'विफल'],
  [/\bUnderstand how\b/gi, 'समझें कि कैसे'],
  [/\bExplain why\b/gi, 'जानें कि क्यों'],
  [/\bTrace how\b/gi, 'ट्रैक करें कि कैसे'],
  [/\bCompare\b/gi, 'तुलना करें'],
  [/\bDiagnose\b/gi, 'पहचानें और ठीक करें'],
  [/\bConfigure\b/gi, 'सेटअप करें'],
  [/\bVerify\b/gi, 'सत्यापित करें'],
];

/**
 * Deterministic, zero-latency English-to-Hindi technical prose converter.
 * Preserves backticked code spans (`kubectl`, `/etc/...`) intact while translating
 * surrounding prose & core technical terminology into clear Hindi.
 */
export function translateTechnicalTextToHi(text: string): string {
  if (!text) return text;
  // Split around inline code (`...`) so commands and flags stay untouched
  const segments = text.split(/(`[^`]+`)/g);
  return segments
    .map((seg) => {
      if (seg.startsWith('`') && seg.endsWith('`')) {
        return seg;
      }
      let out = seg;
      for (const [pattern, replacement] of PHRASE_MAP_HI) {
        out = out.replace(pattern, replacement);
      }
      for (const [pattern, replacement] of TERM_GLOSSARY_HI) {
        out = out.replace(pattern, replacement);
      }
      return out;
    })
    .join('');
}
