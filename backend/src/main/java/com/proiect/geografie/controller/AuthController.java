package com.proiect.geografie.controller;

import com.proiect.geografie.model.GeoQuiz;
import com.proiect.geografie.model.User;
import com.proiect.geografie.repository.GeoQuizRepository;
import com.proiect.geografie.repository.UserRepository;
import com.proiect.geografie.security.JwtService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Bean
    public CommandLineRunner initDefaultData(UserRepository userRepo,
                                             GeoQuizRepository quizRepo,
                                             PasswordEncoder encoder) {
        return args -> {
            if (userRepo.findByUsername("profesor").isEmpty()) {
                userRepo.save(new User("profesor", encoder.encode("prof123"), "ADMIN"));
            }
            if (userRepo.findByUsername("elev").isEmpty()) {
                userRepo.save(new User("elev", encoder.encode("elev123"), "USER"));
            }

            List<GeoQuiz> defaultQuizzes = List.of(
                    // ==================== GEOGRAFIA ROMANIEI ====================
                    new GeoQuiz("Care este cel mai lung fluviu care strabate sau margineste Romania?", "Oltul", "Dunarea", "Muresul", "Siretul", "B", "Geografia Romaniei"),
                    new GeoQuiz("Care dintre urmatoarele orase sunt resedinte de judet in Transilvania?", "Cluj-Napoca", "Constanta", "Sibiu", "Galati", "A, C", "Geografia Romaniei"),
                    new GeoQuiz("Care dintre urmatoarele tari se invecineaza cu Romania?", "Ucraina", "Ungaria", "Spania", "Portugalia", "A, B", "Geografia Romaniei"),
                    new GeoQuiz("Ce treapta de relief ocupa cea mai mare proportie din suprafata Romaniei?", "Muntii", "Dealurile si podisurile", "Campiile", "Luncile si deltele", "B", "Geografia Romaniei"),
                    new GeoQuiz("Care este cel mai inalt varf montan din Romania?", "Omu", "Moldoveanu", "Negoiu", "Pietrosul Rodnei", "B", "Geografia Romaniei"),
                    new GeoQuiz("Care dintre urmatoarele grupe montane apartin Carpatilor Orientali?", "Muntii Rodnei", "Muntii Apuseni", "Muntii Calimani", "Muntii Retezat", "A, C", "Geografia Romaniei"),
                    new GeoQuiz("Ce mare margineste Romania la sud-est?", "Marea Mediterana", "Marea Neagra", "Marea Caspica", "Marea Adriatica", "B", "Geografia Romaniei"),
                    new GeoQuiz("Care dintre urmatoarele regiuni istorice se afla in estul sau sud-estul Romaniei?", "Moldova", "Dobrogea", "Banat", "Crisana", "A, B", "Geografia Romaniei"),
                    new GeoQuiz("Care este cea mai intinsa campie din Romania?", "Campia de Vest", "Campia Romana", "Campia Jijiei", "Campia Transilvaniei", "B", "Geografia Romaniei"),
                    new GeoQuiz("Care dintre urmatoarele rauri se varsa direct in Dunare pe teritoriul Romaniei?", "Oltul", "Siretul", "Somesul", "Crisul Negru", "A, B", "Geografia Romaniei"),
                    new GeoQuiz("Care dintre urmatoarele podisuri se afla in Romania?", "Podisul Dobrogei", "Podisul Getic", "Podisul Bavariei", "Podisul Castiliei", "A, B", "Geografia Romaniei"),
                    new GeoQuiz("Care este cea mai tanara unitate de relief din Romania?", "Podisul Mehedinti", "Delta Dunarii", "Muntii Banatului", "Depresiunea Brasovului", "B", "Geografia Romaniei"),
                    new GeoQuiz("Care dintre urmatoarele depresiuni se afla in interiorul arcului carpatic?", "Depresiunea Brasovului", "Depresiunea Maramuresului", "Depresiunea Colibita", "Depresiunea Jijiei", "A, B", "Geografia Romaniei"),
                    new GeoQuiz("Care este cel mai important port maritim al Romaniei la Marea Neagra?", "Mangalia", "Constanta", "Sulina", "Midia", "B", "Geografia Romaniei"),
                    new GeoQuiz("Care dintre urmatoarele masive apartin Carpatilor Meridionali?", "Muntii Fagaras", "Muntii Parang", "Muntii Ceahlau", "Muntii Gutai", "A, B", "Geografia Romaniei"),
                    new GeoQuiz("Care dintre urmatoarele rauri fac parte din bazinul Tisei?", "Somesul", "Muresul", "Prutul", "Ialomita", "A, B", "Geografia Romaniei"),
                    new GeoQuiz("Ce unitate de relief se remarca prin prezenta reliefului carstic (pesteri, chei, avene) in vestul tarii?", "Muntii Apuseni", "Podisul Moldovei", "Campia Baraganului", "Delta Dunarii", "A", "Geografia Romaniei"),
                    new GeoQuiz("Care dintre urmatoarele orase sunt situate in partea de nord-vest a Romaniei?", "Baia Mare", "Satu Mare", "Braila", "Tulcea", "A, B", "Geografia Romaniei"),
                    new GeoQuiz("Care este cel mai lung rau interior al Romaniei?", "Oltul", "Muresul", "Siretul", "Prutul", "B", "Geografia Romaniei"),
                    new GeoQuiz("Care dintre urmatoarele subunitati apartin Campiei Romane?", "Campia Baraganului", "Campia Burnasului", "Campia Aradului", "Campia Careiului", "A, B", "Geografia Romaniei"),
                    new GeoQuiz("In ce grupa a Carpatilor Orientali se afla Muntii Ceahlau?", "Carpatii Maramuresului si ai Bucovinei", "Carpatii Moldo-Transilvani", "Carpatii Curburii", "Muntii Apuseni", "B", "Geografia Romaniei"),
                    new GeoQuiz("Care dintre urmatoarele resurse naturale se exploateaza in Romania?", "Gaze naturale", "Lignit si carbuni", "Diamante aluvionare", "Aur de mare adancime in delta", "A, B", "Geografia Romaniei"),

                    // ==================== EUROPA ====================
                    new GeoQuiz("Care este capitala statului Suedia?", "Oslo", "Stockholm", "Copenhaga", "Helsinki", "B", "Europa"),
                    new GeoQuiz("Care dintre urmatoarele fluvii traverseaza tari din Europa?", "Dunarea", "Rinul", "Nilul", "Amazonul", "A, B", "Europa"),
                    new GeoQuiz("Care este cel mai inalt varf din muntii Alpi?", "Mont Blanc", "Matterhorn", "Jungfrau", "Zugspitze", "A", "Europa"),
                    new GeoQuiz("Care dintre urmatoarele tari se afla in peninsula Balcanica?", "Grecia", "Bulgaria", "Portugalia", "Danemarca", "A, B", "Europa"),
                    new GeoQuiz("Care este capitala statului Spania?", "Lisabona", "Madrid", "Barcelona", "Sevilia", "B", "Europa"),
                    new GeoQuiz("Care dintre urmatoarele tari fac parte din Peninsula Iberica?", "Spania", "Portugalia", "Italia", "Grecia", "A, B", "Europa"),
                    new GeoQuiz("Care este capitala statului Polonia?", "Cracovia", "Gdansk", "Varsovia", "Wroclaw", "C", "Europa"),
                    new GeoQuiz("Care dintre urmatoarele mari marginesc Europa la nord?", "Marea Baltica", "Marea Norvegiei", "Marea Neagra", "Marea Egee", "A, B", "Europa"),
                    new GeoQuiz("Care este cel mai lung fluviu din Europa?", "Dunarea", "Rinul", "Volga", "Nistru", "C", "Europa"),
                    new GeoQuiz("Care dintre urmatoarele state sunt tari nordice / scandinave?", "Norvegia", "Finlanda", "Ungaria", "Croatia", "A, B", "Europa"),
                    new GeoQuiz("In ce tara se afla orasul Praga?", "Slovacia", "Cehia", "Austria", "Slovenia", "B", "Europa"),
                    new GeoQuiz("Care dintre urmatoarele stramtori se gasesc in Europa sau la limita ei?", "Stramtoarea Bosfor", "Stramtoarea Gibraltar", "Stramtoarea Bering", "Stramtoarea Malacca", "A, B", "Europa"),
                    new GeoQuiz("Care este capitala statului Grecia?", "Salonic", "Atena", "Patras", "Heraklion", "B", "Europa"),
                    new GeoQuiz("Care dintre urmatoarele tari au iesire la Marea Mediterana?", "Italia", "Grecia", "Polonia", "Suedia", "A, B", "Europa"),

                    // ==================== ASIA ====================
                    new GeoQuiz("Care este cea mai populata tara din Asia / lume (in contextul marilor puteri demografice asiatice)?", "India", "Japonia", "Coreea de Sud", "Mongolia", "A", "Asia"),
                    new GeoQuiz("Care dintre urmatoarele deserturi se afla in Asia?", "Desertul Gobi", "Desertul Rub' al Khali", "Desertul Sahara", "Desertul Atacama", "A, B", "Asia"),
                    new GeoQuiz("Care este capitala statului Coreea de Sud?", "Tokyo", "Seul", "Taipei", "Hanoi", "B", "Asia"),
                    new GeoQuiz("Care dintre urmatoarele mari marginesc Asia?", "Marea Japoniei", "Marea Arabiei", "Marea Nordului", "Marea Adriatica", "A, B", "Asia"),
                    new GeoQuiz("Care este capitala statului India?", "Mumbai", "New Delhi", "Bengaluru", "Kolkata", "B", "Asia"),
                    new GeoQuiz("Care dintre urmatoarele fluvii curg in Asia?", "Yangtze", "Mekong", "Dunarea", "Rinul", "A, B", "Asia"),
                    new GeoQuiz("Care este cel mai mare lac / mare interioara de pe glob, situat la granita dintre Europa si Asia?", "Lacul Baikal", "Marea Caspica", "Marea Aral", "Lacul Balaton", "B", "Asia"),
                    new GeoQuiz("Care dintre urmatoarele tari se afla in Asia de Sud-Est?", "Thailanda", "Vietnam", "Iran", "Iordania", "A, B", "Asia"),
                    new GeoQuiz("Care este cel mai adanc lac din lume, situat in Siberia (Asia)?", "Lacul Baikal", "Lacul Victoria", "Lacul Titicaca", "Lacul Ladoga", "A", "Asia"),
                    new GeoQuiz("Care dintre urmatoarele peninsule apartin Asiei?", "Peninsula Arabia", "Peninsula Indochina", "Peninsula Iberica", "Peninsula Scandinava", "A, B", "Asia"),
                    new GeoQuiz("In ce tara asiatica se afla arhipelagul insulelor Honshu, Hokkaido, Kyushu si Shikoku?", "Filipine", "Japonia", "Indonezia", "Sri Lanka", "B", "Asia"),
                    new GeoQuiz("Care dintre urmatoarele tari se afla in Orientul Mijlociu / Asia de Vest?", "Turcia", "Arabia Saudita", "Malaysia", "Cambodgia", "A, B", "Asia"),
                    new GeoQuiz("Care este cea mai intinsa tara din lume, situata in mare parte in Asia de Nord?", "China", "Rusia", "Kazahstan", "Mongolia", "B", "Asia"),
                    new GeoQuiz("Care dintre urmatoarele state sunt insulare in Asia?", "Japonia", "Filipine", "Nepal", "Laos", "A, B", "Asia"),

                    // ==================== GEOGRAFIE MONDIALA ====================
                    new GeoQuiz("Care este capitala statului Japonia?", "Seul", "Beijing", "Tokyo", "Bangkok", "C", "Geografie Mondiala"),
                    new GeoQuiz("Care dintre urmatoarele oceane marginesc continentul America de Nord?", "Oceanul Atlantic", "Oceanul Pacific", "Oceanul Indian", "Oceanul Arctic", "A, B, D", "Geografie Mondiala"),
                    new GeoQuiz("Care este cel mai lung fluviu al lumii (conform majoritatii surselor clasice)?", "Nilul", "Amazonul", "Mississippi", "Yangtze", "A", "Geografie Mondiala"),
                    new GeoQuiz("Care dintre urmatoarele state se afla pe continentul Africa?", "Egipt", "Kenya", "Peru", "Thailanda", "A, B", "Geografie Mondiala"),
                    new GeoQuiz("Care este cel mai mic continent ca suprafata?", "Europa", "Australia (Oceania)", "Antarctica", "America de Sud", "B", "Geografie Mondiala"),
                    new GeoQuiz("Care este cel mai mare desert cald din lume?", "Gobi", "Atacama", "Sahara", "Kalahari", "C", "Geografie Mondiala"),
                    new GeoQuiz("Care dintre urmatoarele tari sunt membre ale Uniunii Europene?", "Germania", "Norvegia", "Italia", "Elvetia", "A, C", "Geografie Mondiala"),
                    new GeoQuiz("In ce lant muntos se afla varful Everest?", "Anzi", "Alpi", "Himalaya", "Stancosi", "C", "Geografie Mondiala"),
                    new GeoQuiz("Care dintre urmatoarele peninsule se gasesc in Europa?", "Peninsula Iberica", "Peninsula Balcanica", "Peninsula Arabia", "Peninsula Indochina", "A, B", "Geografie Mondiala"),
                    new GeoQuiz("Care este capitala statului Brazilia?", "Rio de Janeiro", "Sao Paulo", "Brasilia", "Buenos Aires", "C", "Geografie Mondiala"),
                    new GeoQuiz("Care dintre urmatoarele tari se afla in America de Sud?", "Chile", "Columbia", "Mexic", "Cuba", "A, B", "Geografie Mondiala"),
                    new GeoQuiz("Care este cel mai mare ocean al Terrei ca suprafata?", "Oceanul Atlantic", "Oceanul Indian", "Oceanul Pacific", "Oceanul Arctic", "C", "Geografie Mondiala"),
                    new GeoQuiz("Care este cel mai lung lant muntos de uscat de pe glob (in America de Sud)?", "Muntii Stancosi", "Muntii Anzi", "Muntii Atlas", "Muntii Ural", "B", "Geografie Mondiala"),
                    new GeoQuiz("Care dintre urmatoarele state se afla in Africa de Sud sau estica?", "Africa de Sud", "Tanzania", "Canada", "Argentina", "A, B", "Geografie Mondiala"),
                    new GeoQuiz("Care este capitala statului Canada?", "Toronto", "Vancouver", "Ottawa", "Montreal", "C", "Geografie Mondiala"),
                    new GeoQuiz("Care dintre urmatoarele fluvii se afla in America de Sud?", "Amazonul", "Parana", "Colorado", "Yukon", "A, B", "Geografie Mondiala"),
                    new GeoQuiz("Care continent este acoperit in proportie covarsitoare de calota glaciara si nu are populatie permanenta?", "Antarctica", "Australia", "Europa", "America de Nord", "A", "Geografie Mondiala"),
                    new GeoQuiz("Care dintre urmatoarele tari se afla in Oceania?", "Noua Zeelanda", "Fiji", "Chile", "Peru", "A, B", "Geografie Mondiala"),
                    new GeoQuiz("Ce canal artificial leaga Marea Mediterana de Marea Rosie?", "Canalul Panama", "Canalul Suez", "Canalul Kiel", "Canalul Rin-Main-Dunare", "B", "Geografie Mondiala"),
                    new GeoQuiz("Care dintre urmatoarele tari fac parte din America Centrala / Caraibe?", "Costa Rica", "Cuba", "Bolivia", "Uruguay", "A, B", "Geografie Mondiala"),

                    // ==================== HIDROLOGIE SI CLIMA ====================
                    new GeoQuiz("Ce tip de clima predomina in cea mai mare parte a Romaniei?", "Clima ecuatoriala", "Clima temperat-continentala", "Clima polara", "Clima tropical-musonica", "B", "Hidrologie si Clima"),
                    new GeoQuiz("Care dintre urmatoarele sunt lacuri naturale in Romania?", "Lacul Sfanta Ana", "Lacul Rosu", "Lacul Portile de Fier I", "Lacul Vidraru", "A, B", "Hidrologie si Clima"),
                    new GeoQuiz("Care dintre urmatoarele sunt lacuri de acumulare (antropice) in Romania?", "Lacul Vidraru", "Lacul Izvorul Muntelui (Bicaz)", "Lacul Razim", "Lacul Techirghiol", "A, B", "Hidrologie si Clima"),
                    new GeoQuiz("Ce vant bate dinspre Muntii Banatului si Carpatii Meridionali spre Campia de Vest, aducand aer cald si uscat?", "Crivatul", "Austrul", "Foenul", "Briza marina", "C", "Hidrologie si Clima"),
                    new GeoQuiz("Care dintre urmatoarele mari fac parte din bazinul Oceanului Atlantic sau sunt marginase acestuia?", "Marea Mediterana", "Marea Nordului", "Marea Arabiei", "Marea Japoniei", "A, B", "Hidrologie si Clima"),
                    new GeoQuiz("Ce fenomen climatic este caracteristic zonei mediteraneene?", "Veri calde si uscate, ierni blande si ploioase", "Temperaturi sub 0 grade tot anul", "Ploi abundente zilnice pe tot parcursul anului", "Lipsa totala a precipitatiilor", "A", "Hidrologie si Clima"),
                    new GeoQuiz("Cum se numeste vantul rece si uscat care bate iarna in estul si sud-estul Romaniei?", "Austrul", "Crivatul", "Baltaretul", "Foenul", "B", "Hidrologie si Clima"),
                    new GeoQuiz("Care dintre urmatoarele sunt tipuri de lacuri naturale din Romania?", "Lacuri glaciare (ex. Bucura)", "Lacuri vulcanice (ex. Sfanta Ana)", "Lacuri de baraj hidroenergetic", "Iazuri piscicole", "A, B", "Hidrologie si Clima"),
                    new GeoQuiz("Ce curent oceanic cald influenteaza climatul coastelor vestice ale Europei?", "Curentul Canarelor", "Curentul Golfului (Gulf Stream)", "Curentul Labrador", "Curentul Benguela", "B", "Hidrologie si Clima"),
                    new GeoQuiz("Care dintre urmatoarele tipuri de precipitatii sunt intalnite frecvent vara in zonele de deal si munte?", "Ploi convective / de convectie", "Ploi orografice", "Ploi musonice ecuatoriale", "Ninsoare permanenta la Ecuator", "A, B", "Hidrologie si Clima"),
                    new GeoQuiz("Ce reprezinta regimul hidrologic al unui rau?", "Variatia debitelor si nivelurilor apei pe parcursul anului", "Adancimea maxima a marii in care se varsa", "Lungimea totala a liniei de tarm", "Salinitatea apei din ocean", "A", "Hidrologie si Clima"),
                    new GeoQuiz("Care dintre urmatoarele lacuri sunt situate pe litoralul romanesc al Marii Negre?", "Lacul Techirghiol", "Lacul Siutghiol", "Lacul Balea", "Lacul Capra", "A, B", "Hidrologie si Clima"),
                    new GeoQuiz("In ce zona climatica se incadreaza cea mai mare parte a Europei?", "Zona climatica calda (tropicala)", "Zona climatica temperata", "Zona climatica rece (polara)", "Zona climatica ecuatoriala", "B", "Hidrologie si Clima"),
                    new GeoQuiz("Care dintre urmatoarele elemente caracterizeaza clima temperat-continentala de tranzitie din Romania?", "Patru anotimpuri distincte", "Amplitudini termice moderate spre mari", "Absenta totala a ninsorilor", "Temperaturi medii anuale peste 25 grade C", "A, B", "Hidrologie si Clima"),

                    // ==================== CARTOGRAFIE SI RELIEF ====================
                    new GeoQuiz("Cum se numeste paralela de 0 grade latitudine?", "Meridianul Greenwich", "Ecuatorul", "Tropicul Racului", "Cercul Polar de Nord", "B", "Cartografie si Relief"),
                    new GeoQuiz("Care dintre urmatoarele sunt linii importante de latitudine pe glob?", "Ecuatorul", "Tropicul Capricornului", "Meridianul Prim (0 grade)", "Linia de schimbare a datei", "A, B", "Cartografie si Relief"),
                    new GeoQuiz("Ce reprezinta o scara de proportie de 1 : 100.000 pe o harta?", "1 cm pe harta corespunde la 1 km in teren", "1 cm pe harta corespunde la 100 km in teren", "1 m pe harta corespunde la 100 m in teren", "1 mm pe harta corespunde la 1 km in teren", "A", "Cartografie si Relief"),
                    new GeoQuiz("Care dintre urmatoarele forme de relief sunt rezultate prin actiunea ghetarilor?", "Circurile glaciare", "Vaile glaciare (in forma de U)", "Dunele de nisip", "Atolii coraligeni", "A, B", "Cartografie si Relief"),
                    new GeoQuiz("In ce emisfera (fata de Ecuator si Meridianul 0) se afla Romania?", "Emisfera Nordica si Emisfera Estica", "Emisfera Sudica si Emisfera Vestica", "Emisfera Nordica si Emisfera Vestica", "Emisfera Sudica si Emisfera Estica", "A", "Cartografie si Relief"),
                    new GeoQuiz("Care dintre urmatoarele sunt tipuri de vulcani sau forme vulcanice?", "Stratovulcan", "Vulcan scut", "Delta", "Meandru", "A, B", "Cartografie si Relief"),
                    new GeoQuiz("Cum se numesc liniile imaginare de pe glob care unesc polii si indica longitudinea?", "Paralele", "Meridiane", "Izobare", "Izoterme", "B", "Cartografie si Relief"),
                    new GeoQuiz("Care dintre urmatoarele forme de relief se formeaza prin depuneri de aluviuni la varsarea unui rau?", "Delta", "Lunca aluvionara", "Canion glaciar", "Caldera vulcanica", "A, B", "Cartografie si Relief"),
                    new GeoQuiz("Ce arata curbele de nivel pe o harta topografica?", "Altitudinea punctelor fata de nivelul marii", "Viteza vantului la sol", "Densitatea populatiei pe judete", "Adancimea medie a oceanelor", "A", "Cartografie si Relief"),
                    new GeoQuiz("Care dintre urmatoarele forme de relief sunt specifice zonelor carstice?", "Pesterile", "Cheile", "Morenele frontale", "Lagunele litorale", "A, B", "Cartografie si Relief"),
                    new GeoQuiz("Care este valoarea maxima a latitudinii geografice (la poli)?", "45 grade", "90 grade (Nord sau Sud)", "180 grade", "360 grade", "B", "Cartografie si Relief"),
                    new GeoQuiz("Care dintre urmatoarele sunt forme de relief litoral?", "Faleza", "Plaja", "Cuesta", "Depresiune tectonica", "A, B", "Cartografie si Relief"),
                    new GeoQuiz("Ce indica longitudinea geografica a unui punct pe Pamant?", "Distanta unghiulara fata de Meridianul Greenwich (Est sau Vest)", "Distanta unghiulara fata de Ecuator (Nord sau Sud)", "Altitudinea absoluta in metri", "Presiunea atmosferica normala", "A", "Cartografie si Relief"),
                    new GeoQuiz("Care dintre urmatoarele sunt trepte majore de relief pe uscat?", "Munti", "Podisuri si campii", "Gropi abisale oceanice", "Dorsale medio-oceanice", "A, B", "Cartografie si Relief")
            );

            List<GeoQuiz> existing = quizRepo.findAll();
            for (GeoQuiz q : defaultQuizzes) {
                boolean alreadyExists = existing.stream()
                        .anyMatch(ex -> ex.getIntrebare() != null && ex.getIntrebare().equalsIgnoreCase(q.getIntrebare()));
                if (!alreadyExists) {
                    quizRepo.save(q);
                }
            }
        };
    }

    public record LoginRequest(String username, String password) {}

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        return userRepository.findByUsername(request.username())
                .filter(user -> passwordEncoder.matches(request.password(), user.getPassword()))
                .map(user -> {
                    String token = jwtService.generateToken(user.getUsername(), user.getRole());
                    return ResponseEntity.ok(Map.of(
                            "token", token,
                            "username", user.getUsername(),
                            "role", user.getRole()
                    ));
                })
                .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "Utilizator sau parola gresita!")));
    }
}