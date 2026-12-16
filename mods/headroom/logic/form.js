const NAMED = ["list", "rail", "strip", "detail"];

const RAIL_BELOW = 160;
export const STRIP_BELOW = 48;

export function chooseForm(props, size) {
  if (props.connect) return "connect";
  if (isAccountId(props.remove)) return "remove";
  if (NAMED.includes(props.form)) return props.form;
  if (props.form === "account" && isAccountId(props.account)) return "account";
  if (!size) return "list";
  if (size.width < RAIL_BELOW) return "rail";
  if (size.height < STRIP_BELOW) return "strip";
  return "list";
}

const isAccountId = (id) => typeof id === "string" && id !== "";
