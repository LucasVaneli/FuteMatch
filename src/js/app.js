import { GROUP_WEEKDAY_LABEL } from "./domain/Group.js";
import { PLAYER_SIDE } from "./domain/Player.js";
import { AuthService } from "./services/AuthService.js";
import { DrawService } from "./services/DrawService.js";
import { DashboardService } from "./services/DashboardService.js";
import { SupabaseFuteMatchRepository } from "./services/SupabaseFuteMatchRepository.js";
import { RankingService } from "./services/RankingService.js";
import { DrawView } from "./ui/DrawView.js";
import { supabase } from "./supabaseClient.js";

const repository = new SupabaseFuteMatchRepository(supabase);
const authService = new AuthService(supabase, repository);
let toastTimer;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const elements = {
  authScreen: $("#auth-screen"), app: $("#app"), authTabs: $$("[data-auth-tab]"),
  loginForm: $("#login-form"), loginEmail: $("#login-email"), loginPassword: $("#login-password"), loginError: $("#login-error"),
  registerForm: $("#register-form"), registerName: $("#register-name"), registerEmail: $("#register-email"), registerBirthDate: $("#register-birth-date"), registerSide: $("#register-side"), registerPassword: $("#register-password"), registerError: $("#register-error"), registerMessage: $("#register-message"),
  sidebar: $(".sidebar"), mobileMenuButton: $("#mobile-menu-button"), navItems: $$("[data-page]"), pages: $$("[data-page-section]"), goToButtons: $$("[data-go-to]"),
  profileAvatar: $("#profile-avatar"), profileName: $("#profile-name"), profileSide: $("#profile-side"), logoutButton: $("#logout-button"), welcomeTitle: $("#welcome-title"),
  myGroupsList: $("#my-groups-list"), inactiveGroupsSection: $("#inactive-groups-section"), inactiveGroupsList: $("#inactive-groups-list"), groupForm: $("#group-form"), groupName: $("#group-name"), groupWeekday: $("#group-weekday"), groupStartTime: $("#group-start-time"), groupEndTime: $("#group-end-time"), groupError: $("#group-error"),
  detailGroupName: $("#detail-group-name"), detailGroupSchedule: $("#detail-group-schedule"), detailMemberCount: $("#detail-member-count"), detailPresentCount: $("#detail-present-count"), detailTime: $("#detail-time"), detailMembers: $("#detail-members"), detailManagementPanel: $("#detail-management-panel"), detailScheduleForm: $("#detail-schedule-form"), detailWeekday: $("#detail-weekday"), detailStartTime: $("#detail-start-time"), detailEndTime: $("#detail-end-time"), detailScheduleError: $("#detail-schedule-error"), detailAddPlayerSelect: $("#detail-add-player-select"), detailAddPlayerButton: $("#detail-add-player-button"), detailAddPlayerError: $("#detail-add-player-error"), detailDeactivateGroupButton: $("#detail-deactivate-group-button"), detailDeleteGroupButton: $("#detail-delete-group-button"),
  attendanceDateLabel: $("#attendance-date-label"), attendanceList: $("#attendance-list"),
  barbecueList: $("#barbecue-list"), barbecueOrganizerPanel: $("#barbecue-organizer-panel"), barbecueForm: $("#barbecue-form"), barbecueGroupSelect: $("#barbecue-group-select"), barbecueDate: $("#barbecue-date"), barbecueError: $("#barbecue-error"), barbecueOrganizerEvents: $("#barbecue-organizer-events"),
  drawGroupSelect: $("#draw-group-select"), drawEmpty: $("#draw-empty"), drawContent: $("#draw-content"), drawGuestPanel: $("#draw-guest-panel"), drawGuestForm: $("#draw-guest-form"), drawGuestName: $("#draw-guest-name"), drawGuestSide: $("#draw-guest-side"), drawGuestError: $("#draw-guest-error"), drawGuestList: $("#draw-guest-list"), drawForm: $("#draw-form"), leftPlayerOptions: $("#left-player-options"), rightPlayerOptions: $("#right-player-options"), selectionSummaryTitle: $("#selection-summary-title"), selectionSummaryDescription: $("#selection-summary-description"), drawButton: $("#draw-button"), redrawButton: $("#redraw-button"), formError: $("#form-error"), resultsSection: $("#results-section"), pairsList: $("#pairs-list"), pairTemplate: $("#pair-template"),
  resultsGroupSelect: $("#results-group-select"), resultsDate: $("#results-date"), resultsDescription: $("#results-description"), pairResultsList: $("#pair-results-list"), manualPairPanel: $("#manual-pair-panel"), manualPairForm: $("#manual-pair-form"), manualLeftPlayer: $("#manual-left-player"), manualRightPlayer: $("#manual-right-player"), manualWins: $("#manual-wins"), manualPairError: $("#manual-pair-error"),
  rankingGroupSelect: $("#ranking-group-select"), rankingLeft: $("#ranking-left"), rankingRight: $("#ranking-right"),
  dashboardGroupSelect: $("#dashboard-group-select"), dashboardPeriodSelect: $("#dashboard-period-select"), dashboardStartLabel: $("#dashboard-start-label"), dashboardEndLabel: $("#dashboard-end-label"), dashboardStartDate: $("#dashboard-start-date"), dashboardEndDate: $("#dashboard-end-date"), dashboardEmpty: $("#dashboard-empty"), dashboardContent: $("#dashboard-content"), dashboardTopPlayer: $("#dashboard-top-player"), dashboardTopPlayerDetail: $("#dashboard-top-player-detail"), dashboardTopPair: $("#dashboard-top-pair"), dashboardTopPairDetail: $("#dashboard-top-pair-detail"), dashboardMostPresent: $("#dashboard-most-present"), dashboardMostPresentDetail: $("#dashboard-most-present-detail"), dashboardNights: $("#dashboard-nights"), dashboardTotalWins: $("#dashboard-total-wins"), dashboardTrend: $("#dashboard-trend"), dashboardTopPlayers: $("#dashboard-top-players"), dashboardTopPairs: $("#dashboard-top-pairs"), dashboardPeriodRanking: $("#dashboard-period-ranking"),
  toast: $("#toast"),
};

const drawView = new DrawView({ resultsSection: elements.resultsSection, pairsList: elements.pairsList, pairTemplate: elements.pairTemplate, errorElement: elements.formError });

const escapeHtml = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
const formatDate = (value) => new Intl.DateTimeFormat("pt-BR").format(new Date(`${value}T12:00:00`));
const daysUntil = (value) => {
  const [year, month, day] = value.split("-").map(Number);
  const [currentYear, currentMonth, currentDay] = today().split("-").map(Number);
  return Math.round(
    (Date.UTC(year, month - 1, day) -
      Date.UTC(currentYear, currentMonth - 1, currentDay)) /
      86400000,
  );
};
const sideLabel = (side) =>
  side === PLAYER_SIDE.LEFT ? "Esquerda" : "Direita";
const weekdayLabel = (weekday) =>
  GROUP_WEEKDAY_LABEL[Number(weekday)] ?? "Dia não definido";
const scheduleLabel = (group) => {
  const day = weekdayLabel(group.weekday);
  const time =
    group.startTime && group.endTime
      ? `${group.startTime} às ${group.endTime}`
      : "Horário não definido";
  return `${day} • ${time}`;
};

const showToast = (message) => {
  clearTimeout(toastTimer); elements.toast.textContent = message; elements.toast.classList.add("is-visible");
  toastTimer = setTimeout(() => elements.toast.classList.remove("is-visible"), 2600);
};

const currentPlayer = () => repository.getCurrentPlayer();
const currentAccount = () => repository.getCurrentAccount();
const myGroups = () => currentAccount()
  ? repository.getGroupsForUser(currentAccount().id)
  : [];

const canAccessGroup = (groupId) =>
  Boolean(currentAccount() && repository.isUserInGroup(currentAccount().id, groupId));

const selectAccessibleGroup = (groupId) => {
  if (!canAccessGroup(groupId)) {
    showToast("Essa patota não está vinculada ao seu usuário.");
    return false;
  }

  repository.setCurrentGroup(groupId);
  return true;
};

const showPage = (name) => {
  elements.pages.forEach((page) => page.classList.toggle("is-hidden", page.dataset.pageSection !== name));
  elements.navItems.forEach((item) => item.classList.toggle("is-active", item.dataset.page === name));
  elements.sidebar.classList.remove("is-open");
  if (name === "groups") renderMyGroups();
  if (name === "group-detail") renderGroupDetail();
  if (name === "attendance") renderAttendance();
  if (name === "barbecue") renderBarbecue();
  if (name === "draw") renderDraw();
  if (name === "results") renderResults();
  if (name === "ranking") renderRanking();
  if (name === "dashboard") renderDashboard();
  window.scrollTo({ top: 0, behavior: "smooth" });
};

const navigateTo = async (name) => {
  try {
    if (currentAccount()) {
      await repository.sync();
    }
  } catch (error) {
    showToast("Não foi possível atualizar os dados agora.");
  }

  showPage(name);
};

const showAuthTab = (tab) => {
  elements.authTabs.forEach((button) => button.classList.toggle("is-active", button.dataset.authTab === tab));
  elements.loginForm.classList.toggle("is-hidden", tab !== "login");
  elements.registerForm.classList.toggle("is-hidden", tab !== "register");
};

const renderProfile = () => {
  const player = currentPlayer();
  if (!player) return;
  elements.profileAvatar.textContent = player.name.charAt(0).toUpperCase();
  elements.profileName.textContent = player.name;
  elements.profileSide.textContent = sideLabel(player.side);
  elements.welcomeTitle.textContent = `Fala, ${player.name.split(" ")[0]}!`;
};

const groupOptions = (select, groups, preferredId) => {
  const selected = preferredId && groups.some((group) => group.id === preferredId) ? preferredId : groups[0]?.id;
  select.innerHTML = groups.length ? groups.map((group) => `<option value="${group.id}" ${group.id === selected ? "selected" : ""}>${escapeHtml(group.name)}</option>`).join("") : '<option value="">Nenhuma patota</option>';
  return selected ?? null;
};

const confirmPermanentGroupDeletion = (group) => {
  const accepted = window.confirm(
    `Excluir “${group.name}” definitivamente?\n\nSerão apagados os vínculos de atletas, presenças, churrascos, confirmações, noites e resultados desta patota. Esta ação não pode ser desfeita.`,
  );

  if (!accepted) return false;

  const typedName = window.prompt(
    `Para confirmar, digite exatamente o nome da patota:\n${group.name}`,
  );

  if (typedName?.trim() !== group.name) {
    showToast("Exclusão cancelada: o nome informado não confere.");
    return false;
  }

  return true;
};

const renderMyGroups = () => {
  const groups = myGroups();
  const account = currentAccount();
  const inactiveGroups = account
    ? repository
        .getGroupsOrganizedByUser(account.id, { includeInactive: true })
        .filter((group) => group.active === false)
    : [];

  if (!groups.length) {
    elements.myGroupsList.innerHTML = `<div class="empty-state"><strong>Você ainda não está em nenhuma patota ativa</strong><span>Crie uma nova patota, peça para um organizador adicionar seu atleta ou reative uma patota arquivada abaixo.</span><button class="button button--primary" type="button" data-empty-create>+ Criar patota</button></div>`;
    elements.myGroupsList
      .querySelector("[data-empty-create]")
      ?.addEventListener("click", () => showPage("create-group"));
  } else {
    const player = currentPlayer();
    const date = today();

    elements.myGroupsList.innerHTML = groups
      .map((group) => {
        const attendanceWindow = repository.getAttendanceWindow(group.id, date);
        const attendance = attendanceWindow.targetDate
          ? repository.getPlayerAttendance(
              group.id,
              player.id,
              attendanceWindow.targetDate,
            )
          : null;
        const members = repository.getPlayersByGroup(group.id).length;
        const isOwner = repository.isGroupOrganizer(group.id, account?.id);

        let status = "Dia não definido";
        if (attendanceWindow.available) {
          if (!attendanceWindow.isOpen) {
            status = `Votação abre ${formatDate(attendanceWindow.opensOn)}`;
          } else if (attendance?.status === "present") {
            status = "Presença confirmada";
          } else if (attendance?.status === "absent") {
            status = "Ausência informada";
          } else {
            status = "Presença pendente";
          }
        }

        return `<article class="group-card"><div class="group-card__top"><span class="group-card__icon">🏖️</span><div class="group-card__badges">${isOwner ? '<span class="meta-chip owner-chip">Organizador</span>' : ""}<div class="group-card__status"><span class="meta-chip">👥 ${members} atletas</span><span class="meta-chip">${escapeHtml(status)}</span></div></div></div><h2>${escapeHtml(group.name)}</h2><p>${scheduleLabel(group)}</p><div class="group-card__actions"><button class="button button--secondary button--small" type="button" data-open-group="${group.id}">Ver patota</button><button class="button button--ghost button--small" type="button" data-presence-group="${group.id}">Presença</button></div></article>`;
      })
      .join("");
  }

  elements.inactiveGroupsSection.classList.toggle(
    "is-hidden",
    !inactiveGroups.length,
  );

  elements.inactiveGroupsList.innerHTML = inactiveGroups
    .map((group) => {
      const members = repository.getPlayersByGroup(group.id, {
        includeInactive: true,
      }).length;

      return `<article class="inactive-group-card"><div><span class="status-pill">Inativa</span><h3>${escapeHtml(group.name)}</h3><p>${scheduleLabel(group)} • ${members} atleta(s)</p></div><div class="inactive-group-card__actions"><button class="button button--secondary button--small" type="button" data-reactivate-group="${group.id}">Reativar</button><button class="button button--danger button--small" type="button" data-delete-inactive-group="${group.id}">Excluir definitivamente</button></div></article>`;
    })
    .join("");
};

const renderGroupDetail = () => {
  const group = repository.getGroupById(repository.getCurrentGroupId());
  const account = currentAccount();

  if (!group || !account || !repository.isUserInGroup(account.id, group.id)) {
    repository.setCurrentGroup(null);
    showPage("groups");
    return;
  }

  const players = repository.getPlayersByGroup(group.id);
  const attendanceWindow = repository.getAttendanceWindow(group.id, today());
  const attendances = attendanceWindow.targetDate
    ? repository.getAttendance(group.id, attendanceWindow.targetDate)
    : [];
  const presentIds = new Set(
    attendances
      .filter((item) => item.status === "present")
      .map((item) => item.playerId),
  );
  const isOwner = repository.isGroupOrganizer(group.id, account.id);
  const ownerPlayerId = repository.getAccountById(group.ownerUserId)?.playerId;

  elements.detailGroupName.textContent = group.name;
  elements.detailGroupSchedule.textContent = `Encontro: ${scheduleLabel(group)}.`;
  elements.detailMemberCount.textContent = players.length;
  elements.detailPresentCount.textContent = presentIds.size;
  elements.detailTime.textContent = group.startTime ?? "--:--";
  elements.detailMembers.innerHTML = players.length
    ? players
        .map((player) => {
          const memberRole = repository.getMemberRole(group.id, player.id);
          const isCreator = player.id === ownerPlayerId;
          const roleLabel = isCreator
            ? "Criador"
            : memberRole === "organizer"
              ? "Organizador"
              : "Atleta";

          const roleControl =
            isOwner && !isCreator
              ? `<select class="member-role-select" data-member-role="${player.id}" aria-label="Cargo de ${escapeHtml(player.name)}"><option value="member" ${memberRole === "member" ? "selected" : ""}>Atleta</option><option value="organizer" ${memberRole === "organizer" ? "selected" : ""}>Organizador</option></select>`
              : `<span class="role-pill role-pill--${isCreator ? "creator" : memberRole}">${roleLabel}</span>`;

          return `<div class="member-row"><div class="member-row__identity"><div class="avatar">${escapeHtml(player.name.charAt(0).toUpperCase())}</div><div class="member-row__text"><strong>${escapeHtml(player.name)}</strong><small>${presentIds.has(player.id) && attendanceWindow.targetDate ? `✅ Confirmado para ${formatDate(attendanceWindow.targetDate)}` : "Presença não confirmada"}</small></div></div><div class="member-row__controls"><span class="side-pill side-pill--${player.side}">${sideLabel(player.side)}</span>${roleControl}${isOwner && !isCreator ? `<button class="button button--danger button--small member-remove-button" type="button" data-remove-player="${player.id}">Remover</button>` : ""}</div></div>`;
        })
        .join("")
    : '<div class="empty-state"><span>Nenhum atleta nesta patota.</span></div>';

  elements.detailManagementPanel.classList.toggle("is-hidden", !isOwner);

  if (!isOwner) {
    elements.detailAddPlayerError.textContent = "";
    elements.detailScheduleError.textContent = "";
    return;
  }

  elements.detailWeekday.value = group.weekday ?? "";
  elements.detailStartTime.value = group.startTime ?? "";
  elements.detailEndTime.value = group.endTime ?? "";
  elements.detailScheduleError.textContent = "";

  const available = repository.getPlayersNotInGroup(group.id);
  elements.detailAddPlayerSelect.disabled = !available.length;
  elements.detailAddPlayerButton.disabled = !available.length;
  elements.detailAddPlayerSelect.innerHTML = available.length
    ? available
        .map(
          (player) =>
            `<option value="${player.id}">${escapeHtml(player.name)} — ${sideLabel(player.side)}</option>`,
        )
        .join("")
    : '<option value="">Nenhum atleta disponível</option>';
  elements.detailAddPlayerError.textContent = "";
};

const renderAttendance = () => {
  const groups = myGroups();
  const player = currentPlayer();
  const account = currentAccount();
  const date = today();

  elements.attendanceDateLabel.textContent = "Janela • 2 dias antes";

  if (!groups.length) {
    elements.attendanceList.innerHTML =
      '<div class="empty-state"><strong>Sem patotas</strong><span>Entre em uma patota para confirmar presença.</span></div>';
    return;
  }

  elements.attendanceList.innerHTML = groups
    .map((group) => {
      const attendanceWindow = repository.getAttendanceWindow(
        group.id,
        date,
      );
      const isOrganizer = repository.isGroupOrganizer(
        group.id,
        account?.id,
      );

      if (!attendanceWindow.available) {
        return `<article class="attendance-card"><div class="attendance-card__head"><div><span class="section-kicker">${escapeHtml(group.name)}</span><h2>${scheduleLabel(group)}</h2></div><span class="status-text">Configuração pendente</span></div><p>O organizador precisa definir o dia da semana desta patota antes de abrir a votação de presença.</p><div class="attendance-locked">Dia da semana ainda não definido.</div></article>`;
      }

      const attendances = repository.getAttendance(
        group.id,
        attendanceWindow.targetDate,
      );
      const attendanceByPlayer = new Map(
        attendances.map((item) => [item.playerId, item]),
      );
      const attendance = attendanceByPlayer.get(player.id) ?? null;
      const present = attendance?.status === "present";
      const absent = attendance?.status === "absent";
      const statusClass = present
        ? "status-text--present"
        : absent
          ? "status-text--absent"
          : "";
      const statusText = attendanceWindow.isOpen
        ? present
          ? "✓ Presença confirmada"
          : absent
            ? "Ausência informada"
            : "Votação aberta"
        : "Votação fechada";

      const occurrenceText =
        attendanceWindow.daysUntil === 0
          ? "Hoje"
          : attendanceWindow.daysUntil === 1
            ? "Amanhã"
            : `${weekdayLabel(group.weekday)}, ${formatDate(attendanceWindow.targetDate)}`;

      if (!attendanceWindow.isOpen) {
        return `<article class="attendance-card"><div class="attendance-card__head"><div><span class="section-kicker">${escapeHtml(group.name)}</span><h2>${occurrenceText} • ${group.startTime ?? "--:--"}</h2></div><span class="status-text">${statusText}</span></div><p>A próxima patota é em <strong>${formatDate(attendanceWindow.targetDate)}</strong>. A votação abre em <strong>${formatDate(attendanceWindow.opensOn)}</strong>, dois dias antes.</p><div class="attendance-locked">🔒 Aguarde a abertura da votação.</div>${isOrganizer ? '<div class="attendance-organizer-hint">Como organizador, você poderá confirmar a presença dos membros assim que a votação abrir.</div>' : ""}</article>`;
      }

      const organizerPanel = isOrganizer
        ? (() => {
            const members = repository.getPlayersByGroup(group.id);
            const presentCount = members.filter(
              (member) =>
                attendanceByPlayer.get(member.id)?.status === "present",
            ).length;

            const rows = members
              .map((member) => {
                const memberAttendance =
                  attendanceByPlayer.get(member.id) ?? null;
                const memberPresent =
                  memberAttendance?.status === "present";
                const memberAbsent =
                  memberAttendance?.status === "absent";
                const memberStatus = memberPresent
                  ? "Presente"
                  : memberAbsent
                    ? "Ausente"
                    : "Pendente";
                const memberStatusClass = memberPresent
                  ? "attendance-member-status--present"
                  : memberAbsent
                    ? "attendance-member-status--absent"
                    : "attendance-member-status--pending";

                return `<div class="attendance-member-row"><div class="attendance-member-row__person"><div class="avatar">${escapeHtml(member.name.charAt(0).toUpperCase())}</div><div><strong>${escapeHtml(member.name)}</strong><small>${sideLabel(member.side)}</small></div></div><span class="attendance-member-status ${memberStatusClass}">${memberStatus}</span><div class="attendance-member-row__actions"><button class="button button--success button--small ${memberPresent ? "is-selected" : ""}" type="button" data-attendance="present" data-group-id="${group.id}" data-player-id="${member.id}" data-attendance-date="${attendanceWindow.targetDate}">✓ Presente</button><button class="button button--danger button--small ${memberAbsent ? "is-selected" : ""}" type="button" data-attendance="absent" data-group-id="${group.id}" data-player-id="${member.id}" data-attendance-date="${attendanceWindow.targetDate}">✕ Ausente</button></div></div>`;
              })
              .join("");

            return `<div class="attendance-organizer-panel"><div class="attendance-organizer-panel__head"><div><span class="section-kicker">ORGANIZAÇÃO</span><h3>Gerenciar presença da patota</h3><p>Confirme quem vai jogar. Membros marcados como presentes recebem <strong>+2 pontos</strong> no ranking.</p></div><span class="meta-chip">${presentCount}/${members.length} presentes</span></div><div class="attendance-members-list">${rows}</div></div>`;
          })()
        : "";

      return `<article class="attendance-card"><div class="attendance-card__head"><div><span class="section-kicker">${escapeHtml(group.name)}</span><h2>${occurrenceText} • ${group.startTime ?? "--:--"}</h2></div><span class="status-text ${statusClass}">${statusText}</span></div><p>Confirme sua presença para <strong>${formatDate(attendanceWindow.targetDate)}</strong>. Participar vale <strong>+2 pontos</strong>.</p><div class="attendance-actions"><button class="button button--success ${present ? "is-selected" : ""}" type="button" data-attendance="present" data-group-id="${group.id}" data-player-id="${player.id}" data-attendance-date="${attendanceWindow.targetDate}">✓ Vou jogar</button><button class="button button--danger ${absent ? "is-selected" : ""}" type="button" data-attendance="absent" data-group-id="${group.id}" data-player-id="${player.id}" data-attendance-date="${attendanceWindow.targetDate}">✕ Não vou</button></div>${organizerPanel}</article>`;
    })
    .join("");
};

const renderBarbecue = () => {
  const account = currentAccount();
  const player = currentPlayer();

  if (!account || !player) return;

  const events = repository.getBarbecueEventsForUser(account.id);
  const organizerGroups = repository.getGroupsOrganizedByUser(account.id);

  elements.barbecueDate.min = today();
  if (!elements.barbecueDate.value) {
    elements.barbecueDate.value = today();
  }

  if (!events.length) {
    elements.barbecueList.innerHTML =
      '<div class="empty-state"><strong>Nenhum churrasco agendado</strong><span>Quando um organizador marcar uma data, ela aparecerá aqui.</span></div>';
  } else {
    elements.barbecueList.innerHTML = events
      .map((event) => {
        const group = repository.getGroupById(event.groupId);
        const confirmation = repository.getPlayerBarbecueConfirmation(
          event.id,
          player.id,
        );
        const remainingDays = daysUntil(event.date);
        const confirmationOpen =
          remainingDays >= 0 && remainingDays <= 7;
        const going = confirmation?.status === "going";
        const notGoing = confirmation?.status === "not_going";

        const availabilityText = confirmationOpen
          ? remainingDays === 0
            ? "É hoje"
            : remainingDays === 1
              ? "É amanhã"
              : `Faltam ${remainingDays} dias`
          : `Confirmação abre em ${remainingDays - 7} dia(s)`;

        const confirmations = repository.getBarbecueConfirmations(event.id);
        const goingPlayers = confirmations
          .filter((item) => item.status === "going")
          .map((item) => repository.getPlayerById(item.playerId))
          .filter(Boolean);

        const confirmedList = goingPlayers.length
          ? goingPlayers
              .map(
                (confirmedPlayer) =>
                  `<span class="barbecue-person">🔥 ${escapeHtml(confirmedPlayer.name)}</span>`,
              )
              .join("")
          : '<span class="muted">Ninguém confirmou ainda.</span>';

        return `<article class="barbecue-card"><div class="barbecue-card__head"><div><span class="section-kicker">${escapeHtml(group?.name ?? "Patota")}</span><h3>🔥 ${formatDate(event.date)}</h3></div><span class="meta-chip">${availabilityText}</span></div><p>Ficar no churrasco vale <strong>+4 pontos</strong>.</p>${
          confirmationOpen
            ? `<div class="barbecue-actions"><button class="button button--success ${going ? "is-selected" : ""}" type="button" data-barbecue-response="going" data-barbecue-event="${event.id}">✓ Vou ficar</button><button class="button ${notGoing ? "button--danger is-selected" : "button--ghost"}" type="button" data-barbecue-response="not_going" data-barbecue-event="${event.id}">Não vou ficar</button></div>`
            : `<div class="barbecue-locked">A confirmação ficará disponível 7 dias antes.</div>`
        }<div class="barbecue-confirmed-panel"><div class="barbecue-confirmed-panel__head"><strong>Quem vai</strong><span class="meta-chip">${goingPlayers.length} confirmado(s)</span></div><div class="barbecue-people">${confirmedList}</div></div></article>`;
      })
      .join("");
  }

  elements.barbecueOrganizerPanel.classList.toggle(
    "is-hidden",
    !organizerGroups.length,
  );

  if (!organizerGroups.length) return;

  groupOptions(
    elements.barbecueGroupSelect,
    organizerGroups,
    elements.barbecueGroupSelect.value,
  );

  const organizerEvents =
    repository.getBarbecueEventsOrganizedByUser(account.id);

  if (!organizerEvents.length) {
    elements.barbecueOrganizerEvents.innerHTML =
      '<div class="empty-state empty-state--compact"><span>Você ainda não agendou nenhum churrasco.</span></div>';
    return;
  }

  elements.barbecueOrganizerEvents.innerHTML = organizerEvents
    .map((event) => {
      const group = repository.getGroupById(event.groupId);
      const confirmations = repository.getBarbecueConfirmations(event.id);
      const goingIds = confirmations
        .filter((confirmation) => confirmation.status === "going")
        .map((confirmation) => confirmation.playerId);
      const goingPlayers = goingIds
        .map((playerId) => repository.getPlayerById(playerId))
        .filter(Boolean);

      const confirmedList = goingPlayers.length
        ? goingPlayers
            .map(
              (confirmedPlayer) =>
                `<span class="barbecue-person">🔥 ${escapeHtml(confirmedPlayer.name)}</span>`,
            )
            .join("")
        : '<span class="muted">Ninguém confirmou ainda.</span>';

      return `<article class="barbecue-admin-card"><div class="barbecue-admin-card__head"><div><strong>${escapeHtml(group?.name ?? "Patota")}</strong><small>${formatDate(event.date)} • ${goingPlayers.length} confirmado(s)</small></div><button class="button button--danger button--small" type="button" data-cancel-barbecue="${event.id}">Cancelar</button></div><div class="barbecue-people">${confirmedList}</div></article>`;
    })
    .join("");
};

const participantKey = (participant) =>
  `${participant.isGuest ? "guest" : "user"}:${participant.id}`;

const participantOption = (participant, checked) =>
  `<label class="player-select-card ${participant.isGuest ? "player-select-card--guest" : ""}"><input type="checkbox" data-draw-participant="${participantKey(participant)}" data-player-side="${participant.side}" ${checked ? "checked" : ""}/><div class="avatar">${escapeHtml(participant.name.charAt(0).toUpperCase())}</div><span class="player-select-card__text"><strong>${escapeHtml(participant.name)}</strong><small>${participant.isGuest ? "Convidado • " : ""}${sideLabel(participant.side)}</small></span>${participant.isGuest ? '<span class="guest-badge">Convidado</span>' : ""}</label>`;

const renderDrawGuests = (groupId, isOwner) => {
  elements.drawGuestPanel.classList.toggle("is-hidden", !isOwner);
  if (!isOwner) return;

  const guests = repository.getGuestsByGroup(groupId);
  elements.drawGuestList.innerHTML = guests.length
    ? guests
        .map(
          (guest) =>
            `<div class="guest-row"><div><strong>${escapeHtml(guest.name)}</strong><small>${sideLabel(guest.side)} • não pontua no ranking</small></div><button class="button button--danger button--small" type="button" data-remove-guest="${guest.id}">Remover</button></div>`,
        )
        .join("")
    : '<div class="empty-state empty-state--compact"><span>Nenhum convidado ativo nesta patota.</span></div>';
};

const updateSelectionSummary = () => {
  const selected = $$('[data-draw-participant]:checked');
  const left = selected.filter(
    (input) => input.dataset.playerSide === PLAYER_SIDE.LEFT,
  ).length;
  const right = selected.filter(
    (input) => input.dataset.playerSide === PLAYER_SIDE.RIGHT,
  ).length;
  const valid = left >= 2 && left === right;

  elements.selectionSummaryTitle.textContent =
    `${selected.length} participantes selecionados`;
  elements.selectionSummaryDescription.textContent = valid
    ? `${left} duplas serão formadas.`
    : "Selecione a mesma quantidade dos dois lados (mínimo 2 + 2).";
  elements.drawButton.disabled = !valid;
};

const getSavedPairs = (groupId, date) => {
  const playersById = new Map(
    repository
      .getPlayersByGroup(groupId, { includeInactive: true })
      .map((player) => [player.id, player]),
  );
  const guestsById = new Map(
    repository
      .getGuestsByGroup(groupId, { includeInactive: true })
      .map((guest) => [guest.id, guest]),
  );

  return repository
    .getPairResults(groupId, date)
    .map((result) => ({
      leftPlayer: result.leftGuestId
        ? guestsById.get(result.leftGuestId)
        : playersById.get(result.leftPlayerId),
      rightPlayer: result.rightGuestId
        ? guestsById.get(result.rightGuestId)
        : playersById.get(result.rightPlayerId),
    }))
    .filter((pair) => pair.leftPlayer && pair.rightPlayer);
};

const renderDraw = () => {
  const groups = myGroups();
  const selectedId = groupOptions(
    elements.drawGroupSelect,
    groups,
    elements.drawGroupSelect.value || repository.getCurrentGroupId(),
  );

  drawView.clearResults();
  drawView.clearError();

  if (!selectedId) {
    elements.drawGuestPanel.classList.add("is-hidden");
    elements.drawEmpty.classList.remove("is-hidden");
    elements.drawContent.classList.add("is-hidden");
    elements.drawEmpty.innerHTML =
      '<strong>Você ainda não possui patotas.</strong>';
    return;
  }

  repository.setCurrentGroup(selectedId);

  const group = repository.getGroupById(selectedId);
  const isOwner = repository.isGroupOrganizer(
    selectedId,
    currentAccount()?.id,
  );
  const attendanceWindow = repository.getAttendanceWindow(
    selectedId,
    today(),
  );

  if (!attendanceWindow.available) {
    elements.drawGuestPanel.classList.add("is-hidden");
    elements.drawEmpty.classList.remove("is-hidden");
    elements.drawContent.classList.add("is-hidden");
    elements.drawEmpty.innerHTML =
      '<strong>Dia da semana não definido</strong><span>O organizador precisa configurar o dia da patota antes do sorteio.</span>';
    return;
  }

  const savedPairs = getSavedPairs(
    selectedId,
    attendanceWindow.targetDate,
  );

  if (!isOwner) {
    elements.drawGuestPanel.classList.add("is-hidden");
    elements.drawForm.classList.add("is-hidden");
    elements.redrawButton.classList.add("is-hidden");

    if (!savedPairs.length) {
      elements.drawEmpty.classList.remove("is-hidden");
      elements.drawContent.classList.add("is-hidden");
      elements.drawEmpty.innerHTML =
        `<strong>Sorteio ainda não realizado</strong><span>O organizador da ${escapeHtml(group?.name ?? "patota")} ainda não definiu as duplas para ${formatDate(attendanceWindow.targetDate)}.</span>`;
      return;
    }

    elements.drawEmpty.classList.add("is-hidden");
    elements.drawContent.classList.remove("is-hidden");
    drawView.renderPairs(savedPairs, { scroll: false });
    return;
  }

  elements.drawEmpty.classList.add("is-hidden");
  elements.drawContent.classList.remove("is-hidden");
  elements.drawForm.classList.remove("is-hidden");
  elements.redrawButton.classList.remove("is-hidden");
  renderDrawGuests(selectedId, true);

  const players = repository.getPlayersByGroup(selectedId);
  const guests = repository.getGuestsByGroup(selectedId);
  const participants = [...players, ...guests];
  const left = participants.filter(
    (participant) => participant.side === PLAYER_SIDE.LEFT,
  );
  const right = participants.filter(
    (participant) => participant.side === PLAYER_SIDE.RIGHT,
  );

  const attendance = repository.getAttendance(
    selectedId,
    attendanceWindow.targetDate,
  );
  const hasResponses = attendance.length > 0;
  const presentIds = new Set(
    attendance
      .filter((item) => item.status === "present")
      .map((item) => item.playerId),
  );

  elements.leftPlayerOptions.innerHTML = left.length
    ? left
        .map((participant) =>
          participantOption(
            participant,
            participant.isGuest
              ? true
              : hasResponses
                ? presentIds.has(participant.id)
                : true,
          ),
        )
        .join("")
    : '<div class="side-empty">Nenhum participante de esquerda.</div>';

  elements.rightPlayerOptions.innerHTML = right.length
    ? right
        .map((participant) =>
          participantOption(
            participant,
            participant.isGuest
              ? true
              : hasResponses
                ? presentIds.has(participant.id)
                : true,
          ),
        )
        .join("")
    : '<div class="side-empty">Nenhum participante de direita.</div>';

  updateSelectionSummary();

  if (savedPairs.length) {
    drawView.renderPairs(savedPairs, { scroll: false });
  }
};

const getSelectedPlayers = () => {
  const groupId = elements.drawGroupSelect.value;
  const selectedKeys = new Set(
    $$('[data-draw-participant]:checked').map(
      (input) => input.dataset.drawParticipant,
    ),
  );
  const participants = [
    ...repository.getPlayersByGroup(groupId),
    ...repository.getGuestsByGroup(groupId),
  ].filter((participant) => selectedKeys.has(participantKey(participant)));

  return {
    leftPlayers: participants.filter(
      (participant) => participant.side === PLAYER_SIDE.LEFT,
    ),
    rightPlayers: participants.filter(
      (participant) => participant.side === PLAYER_SIDE.RIGHT,
    ),
  };
};

const handleDraw = async () => {
  try {
    drawView.clearError();

    const groupId = elements.drawGroupSelect.value;
    if (!repository.isGroupOrganizer(groupId, currentAccount()?.id)) {
      throw new Error("Somente o organizador pode realizar o sorteio.");
    }

    const { leftPlayers, rightPlayers } = getSelectedPlayers();
    const pairs = DrawService.createPairs(leftPlayers, rightPlayers);
    const attendanceWindow = repository.getAttendanceWindow(
      groupId,
      today(),
    );

    if (!attendanceWindow.available) {
      throw new Error(attendanceWindow.reason);
    }

    await repository.saveDrawPairs(
      groupId,
      attendanceWindow.targetDate,
      pairs,
    );
    drawView.renderPairs(pairs);
    showToast("Duplas salvas para os resultados da noite.");
  } catch (error) {
    drawView.showError(error.message);
  }
};

const participantSelectValue = (participant) =>
  `${participant.isGuest ? "guest" : "user"}:${participant.id}`;

const parseParticipantSelectValue = (value) => {
  const [kind, id] = String(value ?? "").split(":");
  if (!id || !["user", "guest"].includes(kind)) {
    throw new Error("Participante inválido.");
  }
  return { kind, id };
};

const participantResultHtml = (participant) =>
  participant
    ? `<strong>${escapeHtml(participant.name)}</strong>${participant.isGuest ? '<span class="guest-badge">Convidado</span>' : ""}`
    : "<strong>Participante</strong>";

const renderResults = () => {
  const groups = myGroups();
  const groupId = groupOptions(
    elements.resultsGroupSelect,
    groups,
    elements.resultsGroupSelect.value || repository.getCurrentGroupId(),
  );

  if (!elements.resultsDate.value) {
    elements.resultsDate.value = today();
  }

  if (!groupId) {
    elements.pairResultsList.innerHTML =
      '<div class="empty-state"><span>Nenhuma patota disponível.</span></div>';
    elements.manualPairPanel.classList.add("is-hidden");
    return;
  }

  const isOwner = repository.isGroupOrganizer(
    groupId,
    currentAccount()?.id,
  );
  const date = elements.resultsDate.value;
  const players = repository.getPlayersByGroup(groupId, {
    includeInactive: true,
  });
  const guests = repository.getGuestsByGroup(groupId, {
    includeInactive: true,
  });
  const playersById = new Map(players.map((player) => [player.id, player]));
  const guestsById = new Map(guests.map((guest) => [guest.id, guest]));
  const results = repository.getPairResults(groupId, date);

  elements.resultsDescription.innerHTML = isOwner
    ? 'Informe quantas partidas cada dupla ganhou. Cada vitória vale <strong>1 ponto apenas para atletas cadastrados</strong>; convidados não pontuam.'
    : 'Visualização dos resultados lançados pelo organizador. <strong>Convidados não pontuam</strong> no ranking.';

  elements.manualPairPanel.classList.toggle("is-hidden", !isOwner);

  elements.pairResultsList.innerHTML = results.length
    ? results
        .map((result) => {
          const leftParticipant = result.leftGuestId
            ? guestsById.get(result.leftGuestId)
            : playersById.get(result.leftPlayerId);
          const rightParticipant = result.rightGuestId
            ? guestsById.get(result.rightGuestId)
            : playersById.get(result.rightPlayerId);

          return `<div class="pair-result-row"><div class="pair-result-row__pair">${participantResultHtml(leftParticipant)}<span>+</span>${participantResultHtml(rightParticipant)}</div>${
            isOwner
              ? `<label class="win-control"><span>Vitórias</span><input type="number" min="0" value="${result.wins}" data-result-wins="${result.id}" /></label>`
              : `<div class="win-readonly"><strong>${result.wins}</strong><span>${Number(result.wins) === 1 ? "vitória" : "vitórias"}</span></div>`
          }</div>`;
        })
        .join("")
    : `<div class="empty-state"><strong>Nenhuma dupla registrada</strong><span>${
        isOwner
          ? "Faça o sorteio ou adicione uma dupla manualmente."
          : "O organizador ainda não lançou resultados para esta data."
      }</span></div>`;

  if (!isOwner) return;

  const activePlayers = repository.getPlayersByGroup(groupId);
  const activeGuests = repository.getGuestsByGroup(groupId);
  const left = [...activePlayers, ...activeGuests].filter(
    (participant) => participant.side === PLAYER_SIDE.LEFT,
  );
  const right = [...activePlayers, ...activeGuests].filter(
    (participant) => participant.side === PLAYER_SIDE.RIGHT,
  );

  const optionHtml = (participant) =>
    `<option value="${participantSelectValue(participant)}">${escapeHtml(participant.name)}${participant.isGuest ? " — Convidado" : ""}</option>`;

  elements.manualLeftPlayer.innerHTML = left.map(optionHtml).join("");
  elements.manualRightPlayer.innerHTML = right.map(optionHtml).join("");
};

const rankingRows = (items) =>
  items.length
    ? items
        .map((item, index) => {
          const adjustmentLabel = item.manualPoints
            ? ` • ${item.manualPoints > 0 ? "+" : ""}${item.manualPoints} pts ajuste`
            : "";

          return `<div class="ranking-row"><span class="ranking-position">${index + 1}</span><div class="ranking-athlete"><strong>${escapeHtml(item.player.name)}</strong><small>${item.wins} vitórias • ${item.nights} presenças • ${item.barbecues} churrascos${adjustmentLabel}</small></div><div class="ranking-score"><strong>${item.totalPoints}</strong><small>pontos</small></div></div>`;
        })
        .join("")
    : '<div class="empty-state"><span>Ainda não há pontuação.</span></div>';

const renderRanking = () => {
  const groups = myGroups();
  const groupId = groupOptions(elements.rankingGroupSelect, groups, elements.rankingGroupSelect.value || repository.getCurrentGroupId());
  if (!groupId) { elements.rankingLeft.innerHTML = elements.rankingRight.innerHTML = '<div class="empty-state"><span>Sem patotas.</span></div>'; return; }
  const ranking = RankingService.calculate(repository.getRankingData(groupId));
  elements.rankingLeft.innerHTML = rankingRows(ranking.left);
  elements.rankingRight.innerHTML = rankingRows(ranking.right);
};

const isoFromDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const dashboardDateRange = () => {
  const endDate = elements.dashboardEndDate.value || today();
  const preset = elements.dashboardPeriodSelect.value;
  const end = new Date(`${endDate}T12:00:00`);

  if (preset === "all") {
    return { startDate: null, endDate };
  }

  if (preset === "custom") {
    return {
      startDate: elements.dashboardStartDate.value || null,
      endDate: elements.dashboardEndDate.value || today(),
    };
  }

  if (preset === "year") {
    return {
      startDate: `${end.getFullYear()}-01-01`,
      endDate,
    };
  }

  const days = Number(preset);
  const start = new Date(end);
  start.setDate(start.getDate() - Math.max(0, days - 1));

  return {
    startDate: isoFromDate(start),
    endDate,
  };
};

const dashboardEmptyHtml = (message) =>
  `<div class="empty-state empty-state--compact"><span>${escapeHtml(message)}</span></div>`;

const dashboardBars = (items, valueKey, formatter, limit = 6) => {
  const rows = items.slice(0, limit);
  if (!rows.length) {
    return dashboardEmptyHtml("Ainda não há dados neste período.");
  }

  const max = Math.max(...rows.map((item) => Number(item[valueKey]) || 0), 1);

  return rows
    .map((item, index) => {
      const value = Number(item[valueKey]) || 0;
      const width = Math.max(4, Math.round((value / max) * 100));

      return `<div class="dashboard-bar-row"><span class="dashboard-bar-position">${index + 1}</span><div class="dashboard-bar-main"><div class="dashboard-bar-label"><strong>${escapeHtml(item.name)}</strong><span>${formatter(item)}</span></div><div class="dashboard-bar-track"><span class="dashboard-bar-fill" style="width:${width}%"></span></div></div></div>`;
    })
    .join("");
};

const dashboardTrendSvg = (items) => {
  if (!items.length) {
    return dashboardEmptyHtml("Sem resultados para montar a evolução.");
  }

  const width = 720;
  const height = 230;
  const paddingX = 34;
  const paddingTop = 24;
  const paddingBottom = 42;
  const plotWidth = width - paddingX * 2;
  const plotHeight = height - paddingTop - paddingBottom;
  const maxWins = Math.max(...items.map((item) => item.wins), 1);
  const stepX = items.length > 1 ? plotWidth / (items.length - 1) : 0;
  const monthLabel = (value) => {
    const [year, month] = value.split("-").map(Number);
    return new Intl.DateTimeFormat("pt-BR", {
      month: "short",
      year: items.length > 6 ? "2-digit" : undefined,
    })
      .format(new Date(year, month - 1, 1))
      .replace(".", "");
  };

  const points = items.map((item, index) => {
    const x = paddingX + (items.length === 1 ? plotWidth / 2 : index * stepX);
    const y =
      paddingTop + plotHeight - (item.wins / maxWins) * plotHeight;
    return { ...item, x, y };
  });

  const polyline = points.map((point) => `${point.x},${point.y}`).join(" ");
  const labels = points
    .map(
      (point) =>
        `<text x="${point.x}" y="${height - 14}" text-anchor="middle">${escapeHtml(monthLabel(point.month))}</text>`,
    )
    .join("");
  const dots = points
    .map(
      (point) =>
        `<circle cx="${point.x}" cy="${point.y}" r="5"><title>${escapeHtml(monthLabel(point.month))}: ${point.wins} vitória(s)</title></circle>`,
    )
    .join("");

  return `<div class="dashboard-chart-scroll"><svg class="dashboard-line-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Evolução das vitórias por mês"><line x1="${paddingX}" y1="${paddingTop + plotHeight}" x2="${width - paddingX}" y2="${paddingTop + plotHeight}" class="dashboard-axis"></line><polyline points="${polyline}" class="dashboard-line"></polyline>${dots}<g class="dashboard-chart-labels">${labels}</g><text x="${paddingX}" y="${paddingTop + 2}" class="dashboard-chart-max">${maxWins}</text></svg></div>`;
};

const renderDashboard = () => {
  const groups = myGroups();
  const groupId = groupOptions(
    elements.dashboardGroupSelect,
    groups,
    elements.dashboardGroupSelect.value ||
      repository.getCurrentGroupId(),
  );

  const custom = elements.dashboardPeriodSelect.value === "custom";
  elements.dashboardStartLabel.classList.toggle("is-hidden", !custom);
  elements.dashboardEndLabel.classList.toggle("is-hidden", !custom);

  if (!elements.dashboardEndDate.value) {
    elements.dashboardEndDate.value = today();
  }

  if (
    custom &&
    !elements.dashboardStartDate.value
  ) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() - 29);
    elements.dashboardStartDate.value = isoFromDate(fallback);
  }

  if (!groupId) {
    elements.dashboardEmpty.classList.remove("is-hidden");
    elements.dashboardContent.classList.add("is-hidden");
    elements.dashboardEmpty.innerHTML =
      '<strong>Sem patotas</strong><span>Entre em uma patota para visualizar as estatísticas.</span>';
    return;
  }

  const { startDate, endDate } = dashboardDateRange();

  if (startDate && endDate && startDate > endDate) {
    elements.dashboardEmpty.classList.remove("is-hidden");
    elements.dashboardContent.classList.add("is-hidden");
    elements.dashboardEmpty.innerHTML =
      '<strong>Período inválido</strong><span>A data inicial precisa ser anterior à data final.</span>';
    return;
  }

  const dashboard = DashboardService.calculate({
    ...repository.getDashboardData(groupId),
    startDate,
    endDate,
  });

  const hasData =
    dashboard.summary.totalWins > 0 ||
    dashboard.periodRanking.length > 0 ||
    dashboard.mostPresent;

  elements.dashboardEmpty.classList.toggle("is-hidden", hasData);
  elements.dashboardContent.classList.toggle("is-hidden", !hasData);

  if (!hasData) {
    elements.dashboardEmpty.innerHTML =
      '<strong>Nenhuma estatística no período</strong><span>Escolha outro intervalo ou registre presença/resultados para começar a montar a dashboard.</span>';
    return;
  }

  elements.dashboardTopPlayer.textContent =
    dashboard.mostVictoriousPlayer?.name ?? "—";
  elements.dashboardTopPlayerDetail.textContent =
    dashboard.mostVictoriousPlayer
      ? `${dashboard.mostVictoriousPlayer.wins} vitória(s) em ${dashboard.mostVictoriousPlayer.nights} noite(s)`
      : "Sem vitórias registradas";

  elements.dashboardTopPair.textContent =
    dashboard.mostVictoriousPair?.name ?? "—";
  elements.dashboardTopPairDetail.textContent =
    dashboard.mostVictoriousPair
      ? `${dashboard.mostVictoriousPair.wins} vitória(s) em ${dashboard.mostVictoriousPair.nights} noite(s)${dashboard.mostVictoriousPair.hasGuest ? " • com convidado" : ""}`
      : "Sem duplas registradas";

  elements.dashboardMostPresent.textContent =
    dashboard.mostPresent?.name ?? "—";
  elements.dashboardMostPresentDetail.textContent =
    dashboard.mostPresent
      ? `${dashboard.mostPresent.attendances} presença(s)`
      : "Sem presenças registradas";

  elements.dashboardNights.textContent = dashboard.summary.nights;
  elements.dashboardTotalWins.textContent =
    `${dashboard.summary.totalWins} vitória(s) registrada(s) • ${dashboard.summary.athletes} atleta(s) ativo(s) no período`;

  elements.dashboardTopPlayers.innerHTML = dashboardBars(
    dashboard.topPlayers,
    "wins",
    (item) => `${item.wins} vitórias • ${item.nights} noites`,
  );

  elements.dashboardTopPairs.innerHTML = dashboardBars(
    dashboard.topPairs,
    "wins",
    (item) =>
      `${item.wins} vitórias • ${item.nights} noites${item.hasGuest ? " • convidado" : ""}`,
  );

  elements.dashboardTrend.innerHTML = dashboardTrendSvg(
    dashboard.monthlyTrend,
  );

  elements.dashboardPeriodRanking.innerHTML =
    dashboard.periodRanking.length
      ? dashboard.periodRanking
          .slice(0, 10)
          .map(
            (item, index) =>
              `<div class="dashboard-ranking-row"><span class="dashboard-ranking-position">${index + 1}</span><div class="dashboard-ranking-player"><strong>${escapeHtml(item.player.name)}</strong><small>${sideLabel(item.player.side)} • ${item.wins} vitórias • ${item.attendances} presenças • ${item.barbecues} churrascos</small></div><strong class="dashboard-ranking-points">${item.totalPoints} pts</strong></div>`,
          )
          .join("")
      : dashboardEmptyHtml("Nenhuma pontuação neste período.");
};

const renderApp = () => {
  renderProfile(); renderMyGroups();
  const groups = myGroups();
  if (groups.length && !repository.getCurrentGroupId()) repository.setCurrentGroup(groups[0].id);
};

const enterApp = () => { elements.authScreen.classList.add("is-hidden"); elements.app.classList.remove("is-hidden"); renderApp(); showPage("groups"); };
const enterAuth = () => { elements.app.classList.add("is-hidden"); elements.authScreen.classList.remove("is-hidden"); showAuthTab("login"); };

// Auth
elements.authTabs.forEach((button) => button.addEventListener("click", () => showAuthTab(button.dataset.authTab)));
elements.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  elements.loginError.textContent = "";

  try {
    await authService.login(
      elements.loginEmail.value,
      elements.loginPassword.value,
    );
    elements.loginForm.reset();
    enterApp();
  } catch (error) {
    elements.loginError.textContent = error.message;
  }
});

elements.registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  elements.registerError.textContent = "";
  elements.registerMessage.textContent = "";

  try {
    const result = await authService.register({
      email: elements.registerEmail.value,
      password: elements.registerPassword.value,
      name: elements.registerName.value,
      birthDate: elements.registerBirthDate.value,
      side: elements.registerSide.value,
    });

    if (result.requiresEmailConfirmation) {
      elements.registerMessage.textContent =
        "Conta criada. Confira seu e-mail para confirmar o cadastro e depois faça login.";
      elements.registerPassword.value = "";
      return;
    }

    elements.registerForm.reset();
    enterApp();
    showToast("Conta criada. Bem-vindo ao FuteMatch!");
  } catch (error) {
    elements.registerError.textContent = error.message;
  }
});

elements.logoutButton.addEventListener("click", async () => {
  try {
    await authService.logout();
    enterAuth();
  } catch (error) {
    showToast(error.message);
  }
});

// Navigation
elements.navItems.forEach((button) =>
  button.addEventListener("click", async () => {
    await navigateTo(button.dataset.page);
  }),
);
elements.goToButtons.forEach((button) =>
  button.addEventListener("click", async () => {
    await navigateTo(button.dataset.goTo);
  }),
);
elements.mobileMenuButton.addEventListener("click", () => elements.sidebar.classList.toggle("is-open"));

// Groups
elements.groupForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  elements.groupError.textContent = "";

  try {
    const group = await repository.createGroup({
      name: elements.groupName.value,
      weekday: elements.groupWeekday.value,
      startTime: elements.groupStartTime.value,
      endTime: elements.groupEndTime.value,
    });

    elements.groupForm.reset();
    repository.setCurrentGroup(group.id);
    renderApp();
    showPage("group-detail");
    showToast(`Patota “${group.name}” criada.`);
  } catch (error) {
    elements.groupError.textContent = error.message;
  }
});
elements.myGroupsList.addEventListener("click", (event) => {
  const open = event.target.closest("[data-open-group]");
  const presence = event.target.closest("[data-presence-group]");
  const groupId = open?.dataset.openGroup ?? presence?.dataset.presenceGroup;

  if (!groupId || !selectAccessibleGroup(groupId)) return;

  if (open) showPage("group-detail");
  else showPage("attendance");
});

elements.inactiveGroupsList.addEventListener("click", async (event) => {
  const reactivateButton = event.target.closest("[data-reactivate-group]");
  const deleteButton = event.target.closest("[data-delete-inactive-group]");
  const groupId =
    reactivateButton?.dataset.reactivateGroup ??
    deleteButton?.dataset.deleteInactiveGroup;

  if (!groupId) return;

  const group = repository.getGroupById(groupId);
  if (!group) return;

  try {
    if (reactivateButton) {
      await repository.setGroupActive(group.id, true);
      renderMyGroups();
      showToast(`Patota “${group.name}” reativada.`);
      return;
    }

    if (!confirmPermanentGroupDeletion(group)) return;

    await repository.deleteGroup(group.id);
    renderMyGroups();
    showToast(`Patota “${group.name}” excluída definitivamente.`);
  } catch (error) {
    showToast(error.message);
  }
});

elements.detailScheduleForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  elements.detailScheduleError.textContent = "";

  try {
    await repository.updateGroupSchedule(
      repository.getCurrentGroupId(),
      {
        weekday: elements.detailWeekday.value,
        startTime: elements.detailStartTime.value,
        endTime: elements.detailEndTime.value,
      },
      currentAccount()?.id,
    );
    renderGroupDetail();
    renderMyGroups();
    showToast("Dia e horário da patota atualizados.");
  } catch (error) {
    elements.detailScheduleError.textContent = error.message;
  }
});

elements.detailAddPlayerButton.addEventListener("click", async () => {
  elements.detailAddPlayerError.textContent = "";
  const groupId = repository.getCurrentGroupId();
  const playerId = elements.detailAddPlayerSelect.value;

  if (!playerId) return;

  try {
    await repository.addPlayerToGroup(
      playerId,
      groupId,
      currentAccount()?.id,
    );
    renderGroupDetail();
    renderMyGroups();
    showToast("Atleta adicionado à patota.");
  } catch (error) {
    elements.detailAddPlayerError.textContent = error.message;
  }
});

elements.detailMembers.addEventListener("change", async (event) => {
  const select = event.target.closest("[data-member-role]");
  if (!select) return;

  const groupId = repository.getCurrentGroupId();
  const player = repository.getPlayerById(select.dataset.memberRole);

  if (!player) return;

  try {
    await repository.updateGroupMemberRole(
      groupId,
      player.id,
      select.value,
      currentAccount()?.id,
    );
    renderGroupDetail();
    renderMyGroups();
    showToast(
      select.value === "organizer"
        ? `${player.name} agora é organizador da patota.`
        : `${player.name} agora é atleta da patota.`,
    );
  } catch (error) {
    renderGroupDetail();
    showToast(error.message);
  }
});

elements.detailMembers.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-remove-player]");
  if (!button) return;

  const groupId = repository.getCurrentGroupId();
  const player = repository.getPlayerById(button.dataset.removePlayer);

  if (!player) return;

  if (!window.confirm(`Remover ${player.name} desta patota?`)) return;

  try {
    await repository.removePlayerFromGroup(
      player.id,
      groupId,
      currentAccount()?.id,
    );
    renderGroupDetail();
    renderMyGroups();
    showToast(`${player.name} foi removido da patota.`);
  } catch (error) {
    showToast(error.message);
  }
});

elements.detailDeactivateGroupButton.addEventListener("click", async () => {
  const group = repository.getGroupById(repository.getCurrentGroupId());
  if (!group) return;

  const accepted = window.confirm(
    `Inativar “${group.name}”?\n\nA patota deixará de aparecer nas telas de presença, sorteio, resultados e ranking, mas todo o histórico será preservado.`,
  );

  if (!accepted) return;

  try {
    await repository.setGroupActive(group.id, false);
    repository.setCurrentGroup(null);
    renderMyGroups();
    showPage("groups");
    showToast(`Patota “${group.name}” inativada.`);
  } catch (error) {
    showToast(error.message);
  }
});

elements.detailDeleteGroupButton.addEventListener("click", async () => {
  const group = repository.getGroupById(repository.getCurrentGroupId());
  if (!group || !confirmPermanentGroupDeletion(group)) return;

  try {
    await repository.deleteGroup(group.id);
    repository.setCurrentGroup(null);
    renderMyGroups();
    showPage("groups");
    showToast(`Patota “${group.name}” excluída definitivamente.`);
  } catch (error) {
    showToast(error.message);
  }
});

// Attendance
elements.attendanceList.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-attendance]");
  if (!button) return;

  const playerId = button.dataset.playerId ?? currentPlayer().id;
  const targetPlayer = repository.getPlayerById(playerId);
  const isOwnAttendance = playerId === currentPlayer().id;

  try {
    await repository.setAttendance({
      groupId: button.dataset.groupId,
      playerId,
      date: button.dataset.attendanceDate,
      status: button.dataset.attendance,
      actorUserId: currentAccount()?.id,
      currentDate: today(),
    });

    renderAttendance();
    renderMyGroups();

    if (isOwnAttendance) {
      showToast(
        button.dataset.attendance === "present"
          ? "Presença confirmada: +2 pontos."
          : "Ausência registrada.",
      );
      return;
    }

    showToast(
      button.dataset.attendance === "present"
        ? `${targetPlayer?.name ?? "Atleta"} confirmado: +2 pontos no ranking.`
        : `${targetPlayer?.name ?? "Atleta"} marcado como ausente.`,
    );
  } catch (error) {
    showToast(error.message);
  }
});

// Barbecue
elements.barbecueForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  elements.barbecueError.textContent = "";

  try {
    await repository.scheduleBarbecue(
      elements.barbecueGroupSelect.value,
      elements.barbecueDate.value,
      currentAccount()?.id,
    );
    renderBarbecue();
    showToast("Churrasco agendado. A confirmação abre 7 dias antes.");
  } catch (error) {
    elements.barbecueError.textContent = error.message;
  }
});

elements.barbecueList.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-barbecue-response]");
  if (!button) return;

  try {
    await repository.setBarbecueConfirmation({
      eventId: button.dataset.barbecueEvent,
      playerId: currentPlayer().id,
      status: button.dataset.barbecueResponse,
      currentDate: today(),
    });
    renderBarbecue();
    showToast(
      button.dataset.barbecueResponse === "going"
        ? "Churrasco confirmado. Os +4 pontos entram no ranking na data do evento."
        : "Você informou que não ficará no churrasco.",
    );
  } catch (error) {
    showToast(error.message);
  }
});

elements.barbecueOrganizerEvents.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-cancel-barbecue]");
  if (!button) return;

  if (!window.confirm("Cancelar este churrasco?")) return;

  try {
    await repository.cancelBarbecue(
      button.dataset.cancelBarbecue,
      currentAccount()?.id,
    );
    renderBarbecue();
    showToast("Churrasco cancelado.");
  } catch (error) {
    showToast(error.message);
  }
});

elements.barbecueGroupSelect.addEventListener("change", renderBarbecue);

// Draw
elements.drawGroupSelect.addEventListener("change", () => {
  if (selectAccessibleGroup(elements.drawGroupSelect.value)) {
    renderDraw();
  }
});

elements.drawGuestForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  elements.drawGuestError.textContent = "";

  const groupId = elements.drawGroupSelect.value;

  try {
    await repository.addGuest({
      groupId,
      name: elements.drawGuestName.value,
      side: elements.drawGuestSide.value,
    });
    elements.drawGuestName.value = "";
    renderDraw();
    showToast("Convidado adicionado ao sorteio.");
  } catch (error) {
    elements.drawGuestError.textContent = error.message;
  }
});

elements.drawGuestList.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-remove-guest]");
  if (!button) return;

  const guest = repository.getGuestById(button.dataset.removeGuest);
  if (!guest) return;

  if (!window.confirm(`Remover ${guest.name} dos convidados ativos?`)) return;

  try {
    await repository.setGuestActive(guest.id, false);
    renderDraw();
    showToast(`${guest.name} foi removido dos próximos sorteios.`);
  } catch (error) {
    showToast(error.message);
  }
});
elements.drawForm.addEventListener("change", (event) => {
  if (event.target.matches("[data-draw-participant]")) {
    drawView.clearResults();
    updateSelectionSummary();
  }
});
elements.drawForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  await handleDraw();
});
elements.redrawButton.addEventListener("click", async () => {
  await handleDraw();
});

// Results
elements.resultsGroupSelect.addEventListener("change", renderResults);
elements.resultsDate.addEventListener("change", renderResults);
elements.pairResultsList.addEventListener("change", async (event) => {
  const input = event.target.closest("[data-result-wins]");
  if (!input) return;

  const groupId = elements.resultsGroupSelect.value;
  if (!repository.isGroupOrganizer(groupId, currentAccount()?.id)) {
    showToast("Somente o organizador pode alterar os resultados.");
    renderResults();
    return;
  }

  try {
    await repository.updatePairWins(
      input.dataset.resultWins,
      input.value,
    );
    showToast("Vitórias atualizadas.");
  } catch (error) {
    showToast(error.message);
    renderResults();
  }
});
elements.manualPairForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  elements.manualPairError.textContent = "";

  const groupId = elements.resultsGroupSelect.value;
  if (!repository.isGroupOrganizer(groupId, currentAccount()?.id)) {
    elements.manualPairError.textContent =
      "Somente o organizador pode adicionar pontuação.";
    return;
  }

  try {
    const leftParticipant = parseParticipantSelectValue(
      elements.manualLeftPlayer.value,
    );
    const rightParticipant = parseParticipantSelectValue(
      elements.manualRightPlayer.value,
    );

    await repository.addPairResult({
      groupId,
      date: elements.resultsDate.value || today(),
      leftPlayerId:
        leftParticipant.kind === "user" ? leftParticipant.id : null,
      leftGuestId:
        leftParticipant.kind === "guest" ? leftParticipant.id : null,
      rightPlayerId:
        rightParticipant.kind === "user" ? rightParticipant.id : null,
      rightGuestId:
        rightParticipant.kind === "guest" ? rightParticipant.id : null,
      wins: elements.manualWins.value,
    });
    elements.manualWins.value = 0;
    renderResults();
    showToast("Dupla registrada.");
  } catch (error) {
    elements.manualPairError.textContent = error.message;
  }
});

// Ranking
elements.rankingGroupSelect.addEventListener("change", renderRanking);

// Dashboard
elements.dashboardGroupSelect.addEventListener("change", renderDashboard);
elements.dashboardPeriodSelect.addEventListener("change", renderDashboard);
elements.dashboardStartDate.addEventListener("change", renderDashboard);
elements.dashboardEndDate.addEventListener("change", renderDashboard);

await repository.initialize();

if (authService.getCurrentAccount()) {
  enterApp();
} else {
  enterAuth();
}

supabase.auth.onAuthStateChange((event, session) => {
  setTimeout(async () => {
    if (event === "SIGNED_IN" && session?.user) {
      repository.setAuthenticatedUser(session.user);
      await repository.sync();

      if (elements.app.classList.contains("is-hidden")) {
        enterApp();
      }
    }

    if (event === "SIGNED_OUT") {
      repository.setAuthenticatedUser(null);
      enterAuth();
    }
  }, 0);
});
